// threshold-false-met.test.js — false Met שנמצאו במדידה על מכרזים אמיתיים (14/12/2026).
// משרד התקשורת 10/2026 ודנה הנדסה 02/26 (tools/fixtures). הקטעים כאן מועתקים מהטקסט המחולץ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkThresholds, checkRedFlags } from '../src/engine/stub/index.js';
import { extractThresholdSection } from '../src/lib/tenderSections.js';

const CO = { senior_experience_years: '12', certified_staff: '4', public_sector_experience: 'כן', avg_turnover: '18000000' };
const checks = (text) => checkThresholds(text, CO).checks;
const byTopic = (text, topic) => checks(text).find((c) => c.topic === topic);

test('שם החוק "חוק עסקאות גופים ציבוריים" אינו דרישה לניסיון עם גופים ציבוריים', () => {
  assert.equal(byTopic('4.2.2 המציע עומד בדרישות חוק עסקאות גופים ציבוריים, התשל"ו - 1976', 'public'), undefined);
  assert.equal(byTopic('נספח ה\' תצהיר לפי חוק עסקאות וגופים ציבוריים, התשל"ו – 1976', 'public'), undefined);
});

test('הגדרה ("גוף ציבורי" – עירייה...) אינה דרישה', () => {
  assert.equal(byTopic('"גוף ציבורי" – עירייה, רשות מקומית, משרד ממשלתי, תאגיד סטטוטורי', 'public'), undefined);
});

test('דרישה אמיתית לגופים ציבוריים ממשיכה להיתפס', () => {
  assert.equal(byTopic('2.2.1.1 הפרויקטים הוענקו לגופים ציבוריים.', 'public')?.status, 'met');
});

test('"אישור רו"ח" / "תצהיר עו"ד" אינם דרישה לעובדים מוסמכים', () => {
  assert.equal(byTopic('11.2.1.3.2 לצורך הוכחת עמידה בתנאי סף זה, על המציע לצרף אישור רו"ח', 'staff'), undefined);
  assert.equal(byTopic('על המציע לצרף תצהיר עו"ד בהתאם למפורט בנספח.', 'staff'), undefined);
});

test('"כנדרש בסעיף 13" אינו יוצר דרישה ל-13 עובדים מוסמכים', () => {
  assert.equal(byTopic('ערבות מכרז עבור כל יועץ מוצע, כנדרש בסעיף\n13 שלהלן. נספח ו\' אישור רו"ח המציע', 'staff'), undefined);
});

test('דרישה אמיתית למספר רואי חשבון ממשיכה להיתפס ולהשוות', () => {
  const c = byTopic('למציע 5 רואי חשבון מועסקים', 'staff');
  assert.equal(c.required, '5');
  assert.equal(c.status, 'gap');
});

test('תנאי אישי ליועץ המוצע: לא met מתוך ותק החברה', () => {
  const c = byTopic('6.2.2 ליועץ המוצע 5 שנות ניסיון בניהול של פרויקטים טכנולוגיים', 'years');
  assert.equal(c.status, 'unknown');
  assert.equal(c.subject, 'person');
});

test('ניסיון היועץ מול גוף ציבורי: unknown, לא met מתוך ניסיון החברה', () => {
  const c = byTopic('6.3.2 היועץ המוצע בעל ניסיון בניהול פרויקט אחד לפחות עבור גוף ציבורי', 'public');
  assert.equal(c.status, 'unknown');
  assert.equal(c.subject, 'person');
});

test('תנאי שנים על המציע (לא אדם) ממשיך להשוות מול הפרופיל', () => {
  assert.equal(byTopic('למציע 5 שנות ניסיון במתן שירותים דומים', 'years').status, 'met');
});

test('פרק תנאי הסף נמצא גם כשתוכן העניינים מופיע לפניו', () => {
  const doc = ['1 . רקע', '6 . תנאי סף להשתתפות במכרז', '7 . ניקוד', '', '6 . תנאי סף להשתתפות במכרז',
    '6.1 . אודות המציע', '6.1.1 . המציע הינו תאגיד הרשום כדין בישראל.', '7 . אופן ניקוד ההצעות'].join('\n');
  const s = extractThresholdSection(doc);
  assert.equal(s.found, true);
  assert.equal(s.requirements[0].clause, '6.1.1');
});

test('פרק תנאי הסף נמצא גם כשהמילה מפוצלת ("תנאי ם להשתתפות")', () => {
  const doc = ['4 . תנאי ם להשתתפות במכרז', '4.2 . תנאי סף מנהליים :', '4.2.1 . המציע רשום כדין.', '5 . ניקוד ה הצעות'].join('\n');
  assert.equal(extractThresholdSection(doc).found, true);
});

test('קבוצת "הערות על תנאי הסף" אינה דרישה', () => {
  const doc = ['6 . תנאי סף', '6.1 . אודות המציע', '6.1.1 . המציע רשום כדין.', '6.4 . הערות על תנאי הסף',
    '6.4.1 . החברה רשאית לפסול הצעות.', '7 . ניקוד'].join('\n');
  const s = extractThresholdSection(doc);
  assert.deepEqual(s.requirements.map((r) => r.clause), ['6.1.1']);
});

test('"5 ." בלי אותיות (סוף משפט שנשבר) אינו סוגר את הפרק', () => {
  const doc = ['2 . תנאי סף', '2.3 תנאי סף מקצועיים:', '2.3.3 הפעלת מוקד', '2.3.3.1 המציע יחתום על ההצהרה שבנספח', '5 .',
    '2.3.4 יכולות ניתוב BGP', '2.3.4.1 המציע בעל ASN עצמאי', '3 ניקוד ה הצעות'].join('\n');
  assert.deepEqual(extractThresholdSection(doc).requirements.map((r) => r.clause), ['2.3.3', '2.3.4']);
});

test('טעות מספור במכרז: 2.1.3 תחת "2.2 תנאי סף מנהליים" נספר לקבוצה שבה הוא מופיע', () => {
  const doc = ['2 . תנאי ם להשתתפות במכרז', '2.1 כללי', '2.1.1 . רשאי להשתתף מציע העומד בתנאים.',
    '2.2 תנאי סף מנהליים:', '2.1.3 . המציע רשום כדין.', '2.1.4 . המציע עומד בחוק עסקאות גופים ציבוריים.',
    '2.3 תנאי סף מקצועיים:', '2.3.1 נסיון של 36 חודשים', '3 ניקוד'].join('\n');
  const r = extractThresholdSection(doc).requirements;
  assert.deepEqual(r.map((x) => x.clause), ['2.1.3', '2.1.4', '2.3.1']);
  assert.equal(r[0].group, 'תנאי סף מנהליים');
});

// ── רשות המסים 2/2026 (ייעוץ סייבר) ──
test('קינון 5 רמות: סעיף-עטיפה מתפצל לדרישות, וכל דרישה כוללת את כל צאצאיה (כולל הסכום)', () => {
  const doc = ['2 . תנאי ם להשתתפות במכרז', '2.1 תנאי סף להשתתפות במכרז',
    '2.1.1 . רשאי להשתתף במכרז מציע אשר עומד בתנאי הסף המנויים להלן.', '2.1.2 . הוכחת העמידה בתנאי הסף תתבצע לפי פרק ב.',
    '2.3 תנאי סף מקצועיים :', '2.3.1 המציע עומד בתנאים המפורטים להלן :',
    '2.3.1.1 נסיון מקצועי', '2.3.1.1.1 המציע נתן שירותי ייעוץ ל - 4 לקוחות שונים לפחות',
    '2.3.1.2 מחזור כספי', '2.3.1.2.1 למציע מחזור כספי שנתי שלא יפחת מ - 16,000,000 ₪ עבור כל שנה', '2.3.1.2.2 תנאי זה נדרש להתקיים במציע עצמו.',
    '3 ניקוד'].join('\n');
  const r = extractThresholdSection(doc).requirements;
  assert.deepEqual(r.map((x) => x.clause), ['2.3.1.1', '2.3.1.2']);   // משפטי המבוא 2.1.1/2.1.2 אינם תנאים
  assert.match(r[1].text, /16,000,000/);
});

test('מחזור ממוצע 18M מול "16M עבור כל שנה" — unknown, לא met', () => {
  const c = byTopic('2.3.1.2 למציע מחזור כספי שנתי שלא יפחת מ - 16,000,000 ₪ לא כולל מע"מ, עבור כל שנה', 'turnover');
  assert.equal(c.status, 'unknown');
  assert.match(c.have, /בכל שנה/);
});

test('מחזור ממוצע מתחת לרף "בכל שנה" — עדיין gap (לפחות שנה אחת מתחת)', () => {
  const c = checkThresholds('מחזור כספי שלא יפחת מ - 20,000,000 ₪ עבור כל שנה', { avg_turnover: '18000000' }).checks.find((x) => x.topic === 'turnover');
  assert.equal(c.status, 'gap');
});

test('מחזור בלי "כל שנה" — ממוצע ממשיך להיבדק (met)', () => {
  assert.equal(byTopic('למציע מחזור כספי ממוצע שלא יפחת מ - 16,000,000 ₪', 'turnover').status, 'met');
});

test('"4 לקוחות, מתוכם 2 גופים ציבוריים" — "כן" כללי בפרופיל לא מוכיח: unknown', () => {
  const c = byTopic('המציע נתן שירותי ייעוץ ל - 4 לקוחות שונים לפחות, כאשר מתוכם 2 גופים ציבוריים', 'public');
  assert.equal(c.status, 'unknown');
});

test('כנס ספקים חובה — דגל; "אינה חובה" — לא דגל', () => {
  const has = (t) => checkRedFlags(t).flags.some((f) => f.label === 'מפגש/סיור חובה');
  assert.ok(has('2.2.4 . נציגי המציע השתתפו בכנס ספקים שיערך במועד המפורט בסעיף 5.2.2.'));
  assert.ok(has('5.2.1 . ההשתתפות בכנס ורישום המשתתף ברשימת הנוכחים הינה חובה ומהווה תנאי סף'));
  assert.ok(!has('ההשתתפות בכנס הספקים אינה חובה'));
});

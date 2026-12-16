// threshold-false-met.test.js — false Met שנמצאו במדידה על מכרזים אמיתיים (14/12/2026).
// משרד התקשורת 10/2026 ודנה הנדסה 02/26 (tools/fixtures). הקטעים כאן מועתקים מהטקסט המחולץ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkThresholds } from '../src/engine/stub/index.js';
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

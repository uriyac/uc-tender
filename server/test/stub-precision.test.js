// stub-precision.test.js — 5 טעויות שמפתח התשובות של "טיוטה בע״מ" חשף במנוע ה-stub
// (test-data/טיוטה בע״מ/07 - מכרזים לבדיקה). כל בדיקה = מקרה אמיתי מאחד המכרזים D/E.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTender, checkThresholds, checkRedFlags } from '../src/engine/stub/index.js';

const CO = { senior_experience_years: '17', public_sector_experience: 'כן', certified_staff: '14', avg_turnover: '61,500,000 ₪' };
const byTopic = (checks, t) => checks.filter((c) => c.topic === t);

test('שנים של מנהל פרויקט אינן ותק המציע', () => {
  const t = '2.4.1 המציע יעמיד מנהל פרויקט בעל 12 שנות ניסיון לפחות בניהול פרויקטי מערכות מידע.';
  assert.equal(byTopic(checkThresholds(t, CO).checks, 'years').length, 0);
});

test('ותק המציע נבדק גם כשיש באותו פרק דרישת שנים מאיש מפתח', () => {
  const t = ['2.3.1 למציע 10 שנות ניסיון לפחות במתן שירותי ניהול ופיקוח.',
    '2.4.1 המציע יעמיד מנהל פרויקט בעל 15 שנות ניסיון לפחות.'].join('\n');
  const y = byTopic(checkThresholds(t, CO).checks, 'years');
  assert.equal(y.length, 1);
  assert.equal(y[0].required, '10 שנים');
  assert.equal(y[0].status, 'met');
});

test('מחזור מתחום מסוים — לא "עומד" על סמך המחזור הכולל', () => {
  const t = '2.2.1 למציע מחזור הכנסות שנתי ממוצע של 10 מיליון ₪ לפחות מתחום מערכות המידע בשנים 2023–2025. הכנסות מתחומים אחרים לא יובאו בחשבון.';
  const [c] = byTopic(checkThresholds(t, CO).checks, 'turnover');
  assert.equal(c.status, 'unknown');
  assert.equal(c.segment, true);
});

test('מחזור כולל רגיל — עדיין נבדק כרגיל', () => {
  const t = '2.2.1 למציע מחזור הכנסות שנתי ממוצע של 40 מיליון ₪ לפחות בשנים 2023–2025, מאושר על ידי רואה חשבון.';
  const [c] = byTopic(checkThresholds(t, CO).checks, 'turnover');
  assert.equal(c.status, 'met');
  assert.equal(c.segment, undefined);
});

test('"תעודת" ו"אישור רו״ח" אינם דרישה להעסיק רו״ח/עו״ד', () => {
  const t = ['2.3.4 המציע מחזיק בתעודת ISO 9001 בתוקף.', '2.2.1 מחזור של 40 מיליון ₪, בצירוף אישור רו״ח.'].join('\n');
  assert.equal(byTopic(checkThresholds(t, CO).checks, 'staff').length, 0);
});

test('דרישה אמיתית לעובדים מוסמכים עדיין מזוהה', () => {
  const t = '2.4.2 המציע מעסיק לפחות 3 רו״ח כעובדים מן המניין.';
  const [c] = byTopic(checkThresholds(t, CO).checks, 'staff');
  assert.equal(c.required, '3');
});

test('שם מכרז: "להקמה" (ולא רק "להקמת") מזוהה כשורת הכותרת', () => {
  const t = ['מועצה מקומית הר-ענבר',
    "מכרז פומבי מס' 22/2027 להקמה, הטמעה ותפעול של מערכת GIS עבור מועצה מקומית הר-ענבר"].join('\n');
  const p = parseTender(t);
  assert.match(p.name, /מערכת GIS/);
  assert.equal(p.code, '#22/2027');
});

test('דגל אדום: אחריות לנזקים בלי תקרה', () => {
  const t = '6.3 אחריות המציע לנזקים שייגרמו עקב רשלנות מקצועית אינה מוגבלת בסכום.';
  const f = checkRedFlags(t).flags.find((x) => x.label === 'אחריות בלתי מוגבלת');
  assert.ok(f);
  assert.equal(f.severity, 'high');
});

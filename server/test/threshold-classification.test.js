import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkThresholds } from '../src/engine/stub/index.js';

const clsStatus = (reqText, have) => {
  const { checks } = checkThresholds(reqText, { classification: have });
  const c = checks.find((x) => x.label.includes('סיווג'));
  return c ? c.status : null;
};

test('סיווג קבלני — דרגה נמוכה מהנדרש = פער', () => {
  assert.equal(clsStatus('סיווג קבלני ג-5 לפחות', 'ג-3'), 'gap');
});

test('סיווג קבלני — דרגה שווה לנדרש = עומד', () => {
  assert.equal(clsStatus('סיווג קבלני ג-5 לפחות', 'ג-5'), 'met');
});

test('סיווג קבלני — דרגה גבוהה מהנדרש = עומד', () => {
  assert.equal(clsStatus('סיווג קבלני ג-3 לפחות', 'ג-5'), 'met');
});

test('סיווג קבלני — דרגה כספית נמוכה יותר (ב < ג) = פער', () => {
  assert.equal(clsStatus('סיווג קבלני ג-3', 'ב-4'), 'gap');
});

test('סיווג קבלני — לא הוזן = unknown', () => {
  assert.equal(clsStatus('סיווג קבלני ג-5', ''), 'unknown');
});

test('סיווג קבלני — דרישה בלי דרגה + יש סיווג = עומד', () => {
  assert.equal(clsStatus('נדרש סיווג קבלני בתוקף', 'ג-2'), 'met');
});

// ── נהריה 7/25: הסולם הכספי של פנקס הקבלנים והענף ──
test('סולם כספי: ג-1 עומד בדרישת ב-2 (האות היא דרגה, לא ענף)', () => {
  assert.equal(clsStatus('סיווג קבלני ב-2', 'ג-1'), 'met');
  assert.equal(clsStatus('סיווג קבלני ג-1', 'ב-2'), 'gap');
});

test('"בסיווג 200 ג 1" (בלי "קבלני") מזוהה; פרופיל בלי ענף = unknown עם הסבר', () => {
  const c = checkThresholds('6.2 המציע רשום בפנקס הקבלנים בסיווג 200 ג 1 לפחות', { classification: 'ג-3' })
    .checks.find((x) => x.topic === 'classification');
  assert.equal(c.status, 'unknown');
  assert.match(c.have, /הענף לא מצוין/);
});

test('ענף תואם ודרגה מספיקה = עומד; ענף אחר = פער', () => {
  assert.equal(clsStatus('בסיווג 200 ג 1 לפחות', '200 ג-3'), 'met');
  assert.equal(clsStatus('בסיווג 200 ג 1 לפחות', '100 ג-5'), 'gap');
});

// frontend-xss.test.js — issue #4: שומרי-רגרסיה סטטיים על prototype/index.html + כותרת CSP.
// הבדיקה ההתנהגותית (מכרז מורעל ב-payload → 0 הרצות בכל המסכים) הורצה ידנית בדפדפן; ראה CHANGELOG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(join(ROOT, 'prototype', 'index.html'), 'utf8');

test('esc/jsq גלובליים מוגדרים, ואין הגדרה מקומית שמאפילה עליהם בלי escape', () => {
  assert.match(html, /window\.esc=function/);
  assert.match(html, /window\.jsq=function/);
  assert.ok(!/const (esc|admEsc)=\(?v\)?=>\(v==null\?'':String\(v\)\)/.test(html), 'esc מזויף (בלי escape) חזר לקוד');
});

test("אין אינטרפולציה גולמית בתוך מחרוזת JS של handler — '${x}' חייב להיות ${jsq(x)}", () => {
  const hits = html.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /'\$\{/.test(l)).map(([n]) => n);
  assert.deepEqual(hits, []);
});

test('שדות נתונים מוכרים לא מוזרקים ל-HTML בלי escape', () => {
  const raw = /\$\{\s*(?:[a-z]\w*\.)+(?:name|issuer|title|body|label|reason|requirement|project|filename|source|sourceProject|manualText|text|detail|question|hint)\s*\}/g;
  assert.deepEqual(html.match(raw) || [], []);
});

test('השרת מגדיר Content-Security-Policy וכותרות אבטחה', () => {
  const src = readFileSync(join(ROOT, 'server', 'src', 'index.js'), 'utf8');
  for (const d of ["default-src 'self'", "connect-src 'self'", "base-uri 'self'", "frame-ancestors 'self'"]) assert.ok(src.includes(d), d);
  assert.match(src, /setHeader\('Content-Security-Policy'/);
  assert.match(src, /X-Content-Type-Options/);
});

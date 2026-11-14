// seed-security.test.js — issue #2: אין סיסמת ברירת מחדל ידועה, superadmin חייב להחליף סיסמה,
// השרת מאזין ל-localhost כברירת מחדל, ופעולות איפוס נרשמות ביומן ביקורת.
// כל תרחיש רץ בתהליך-בן מול תיקיית נתונים זמנית — לא נוגע ב-DB הפיתוח.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveSeedPassword, MIN_ADMIN_PASSWORD } from '../src/auth/password.js';

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..');
const KNOWN_WEAK = ['admin' + '1234', 'demo' + '1234']; // הערכים ההיסטוריים — מפוצלים כדי ש-grep יישאר נקי

function runFresh(script, env = {}) {
  const clean = { ...process.env };
  for (const k of ['SUPERADMIN_PASSWORD', 'DEMO_PASSWORD', 'SEED', 'HOST']) delete clean[k];
  return spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: SERVER, encoding: 'utf8',
    env: { ...clean, ENGINE: 'stub', UCT_DATA_DIR: mkdtempSync(join(tmpdir(), 'uct-seed-')), ...env },
  });
}

const PROBE = `
  const store = await import('./src/data/store.js');
  const { verifyPassword } = await import('./src/auth/password.js');
  const check = (email, pws) => { const u = store.getUserByEmail(email);
    return u && { must_reset: u.must_reset, weak: pws.some((p) => verifyPassword(p, u.pass_hash, u.pass_salt)) }; };
  const pws = JSON.parse(process.env.PROBE_PWS);
  console.log('RESULT ' + JSON.stringify({ admin: check('admin@uctender.local', pws), demo: check('demo@uctender.local', pws) }));
`;
const result = (r) => JSON.parse(r.stdout.split('\n').find((l) => l.startsWith('RESULT ')).slice(7));

test('resolveSeedPassword — ריק → אקראית; חלשה → שגיאה; חזקה → כמות שהיא', () => {
  const a = resolveSeedPassword(''), b = resolveSeedPassword(undefined);
  assert.equal(a.generated, true);
  assert.ok(a.password.length >= MIN_ADMIN_PASSWORD);
  assert.notEqual(a.password, b.password);
  assert.throws(() => resolveSeedPassword('short'), /חלשה/);
  assert.deepEqual(resolveSeedPassword('a-long-enough-secret'), { password: 'a-long-enough-secret', generated: false });
});

test('הזרעה בלי SUPERADMIN_PASSWORD — אין סיסמה ידועה, must_reset, והסיסמה מודפסת פעם אחת', () => {
  const r = runFresh(PROBE, { PROBE_PWS: JSON.stringify(KNOWN_WEAK) });
  assert.equal(r.status, 0, r.stderr);
  const { admin, demo } = result(r);
  assert.equal(admin.weak, false);
  assert.equal(admin.must_reset, 1);
  assert.equal(demo.weak, false);
  assert.match(r.stdout, /admin@uctender\.local\s+\/\s+\S{16}/); // מוצגת פעם אחת בלוג
});

test('SEED=empty — רק superadmin, עדיין בלי סיסמה ידועה', () => {
  const r = runFresh(PROBE, { SEED: 'empty', PROBE_PWS: JSON.stringify(KNOWN_WEAK) });
  assert.equal(r.status, 0, r.stderr);
  const { admin, demo } = result(r);
  assert.equal(admin.weak, false);
  assert.equal(admin.must_reset, 1);
  assert.equal(demo, null);
});

test('SUPERADMIN_PASSWORD חלשה — השרת מסרב לעלות', () => {
  const r = runFresh(PROBE, { SEED: 'empty', SUPERADMIN_PASSWORD: KNOWN_WEAK[0], PROBE_PWS: '[]' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /SUPERADMIN_PASSWORD חלשה/);
});

test('SUPERADMIN_PASSWORD חזקה — בשימוש, לא מודפסת, ועדיין must_reset', () => {
  const pw = 'Str0ng-Operator-Secret';
  const r = runFresh(PROBE, { SEED: 'empty', SUPERADMIN_PASSWORD: pw, PROBE_PWS: JSON.stringify([pw]) });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(result(r).admin.weak, true); // כאן "weak" = הסיסמה שסופקה תואמת
  assert.equal(result(r).admin.must_reset, 1);
  assert.ok(!r.stdout.includes(pw));
});

test('DB ישן עם סיסמת ברירת המחדל ההיסטורית — מוחלפת בעלייה הבאה', () => {
  const dir = mkdtempSync(join(tmpdir(), 'uct-legacy-'));
  // עלייה 1: מדמים DB ישן — מחזירים ל-superadmin את הסיסמה ההיסטורית בלי must_reset.
  const r1 = runFresh(`
    const store = await import('./src/data/store.js');
    const u = store.getUserByEmail('admin@uctender.local');
    store.updateUser(u.id, { password: process.env.OLD_PW });
    store.createSession(u.id);
  `, { SEED: 'empty', UCT_DATA_DIR: dir, OLD_PW: KNOWN_WEAK[0] });
  assert.equal(r1.status, 0, r1.stderr);
  // עלייה 2: הסיבוב האוטומטי.
  const r2 = runFresh(PROBE, { SEED: 'empty', UCT_DATA_DIR: dir, PROBE_PWS: JSON.stringify(KNOWN_WEAK) });
  assert.equal(r2.status, 0, r2.stderr);
  assert.equal(result(r2).admin.weak, false);
  assert.equal(result(r2).admin.must_reset, 1);
  assert.match(r2.stdout, /הוחלפה/);
});

test('יומן ביקורת — נרשם, בלי סודות', () => {
  const r = runFresh(`
    const store = await import('./src/data/store.js');
    store.audit({ actor: { id: 'u1', email: 'admin@x.il' }, action: 'account.reset_password', target: 'acct_1', meta: { owner_email: 'o@x.il' } });
    console.log('RESULT ' + JSON.stringify(store.listAudit()));
  `, { SEED: 'empty' });
  assert.equal(r.status, 0, r.stderr);
  const [e] = result(r);
  assert.equal(e.action, 'account.reset_password');
  assert.equal(e.actor_email, 'admin@x.il');
  assert.equal(e.target, 'acct_1');
  assert.deepEqual(e.meta, { owner_email: 'o@x.il' });
});

test('ברירת המחדל להאזנה היא localhost; אין סיסמת ברירת מחדל ב-.env.example', () => {
  const r = runFresh(`const { config } = await import('./src/config.js'); console.log('RESULT ' + JSON.stringify(config.host));`);
  assert.equal(result(r), '127.0.0.1');
  const env = readFileSync(join(SERVER, '.env.example'), 'utf8');
  assert.match(env, /^SUPERADMIN_PASSWORD=$/m);
  for (const w of KNOWN_WEAK) assert.ok(!env.includes(w));
});

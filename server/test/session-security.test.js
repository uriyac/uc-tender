// session-security.test.js — issue #3: טוקן session מ-CSPRNG (256 ביט), ב-DB רק sha256,
// ו-sessions ישנים (טקסט גלוי) אינם תקפים אחרי המיגרציה. רץ בתהליך-בן מול תיקייה זמנית.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..');
function run(script, dir) {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: SERVER, encoding: 'utf8', env: { ...process.env, ENGINE: 'stub', SEED: 'empty', UCT_DATA_DIR: dir },
  });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.split('\n').find((l) => l.startsWith('RESULT ')).slice(7));
}
const newDir = () => mkdtempSync(join(tmpdir(), 'uct-sess-'));

test('טוקן: 256 ביט, ייחודי, תקף; ב-DB נשמר hash בלבד; logout מבטל', () => {
  const out = run(`
    const store = await import('./src/data/store.js');
    const u = store.getUserByEmail('admin@uctender.local');
    const tokens = Array.from({ length: 200 }, () => store.createSession(u.id));
    const t = tokens[0];
    const rows = store.__sessionRowsForTest();
    const valid = !!store.getSessionUser(t);
    const byHash = !!store.getSessionUser(store.hashToken(t)); // ה-hash מה-DB אינו טוקן תקף
    store.deleteSession(t);
    console.log('RESULT ' + JSON.stringify({ tokens, rows, valid, byHash, afterLogout: !!store.getSessionUser(t), hash: store.hashToken(t) }));
  `, newDir());
  assert.equal(new Set(out.tokens).size, 200);
  for (const t of out.tokens) {
    assert.match(t, /^[A-Za-z0-9_-]{43}$/);                 // 32 בייט ב-base64url
    assert.equal(Buffer.from(t, 'base64url').length, 32);
    assert.ok(!out.rows.includes(t));                        // הטוקן הגלוי לא ב-DB
  }
  for (const r of out.rows) assert.match(r, /^[0-9a-f]{64}$/);
  assert.ok(out.rows.includes(out.hash));
  assert.equal(out.valid, true);
  assert.equal(out.byHash, false);
  assert.equal(out.afterLogout, false);
});

test('מיגרציה: session ישן בטקסט גלוי נמחק בעלייה הבאה ואינו תקף', () => {
  const dir = newDir();
  const old = 'sess_mw9bkrs7abcdk3j2h1g0f9';
  run(`
    const store = await import('./src/data/store.js');
    const u = store.getUserByEmail('admin@uctender.local');
    store.__insertRawSessionForTest(process.env.OLD, u.id);
    console.log('RESULT ' + JSON.stringify(store.__sessionRowsForTest()));
  `.replace('process.env.OLD', JSON.stringify(old)), dir);
  const out = run(`
    const store = await import('./src/data/store.js');
    console.log('RESULT ' + JSON.stringify({ rows: store.__sessionRowsForTest(), valid: !!store.getSessionUser(${JSON.stringify(old)}) }));
  `, dir);
  assert.deepEqual(out.rows, []);
  assert.equal(out.valid, false);
});

test('אין Math.random בקוד השרת', () => {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : /\.(m?js|cjs)$/.test(e.name) ? [join(d, e.name)] : []);
  const hits = walk(join(SERVER, 'src')).filter((f) => readFileSync(f, 'utf8').includes('Math.random'));
  assert.deepEqual(hits, []);
});

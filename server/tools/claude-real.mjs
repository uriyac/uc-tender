// claude-real.mjs — הרצת מנוע Claude על 5 המכרזים האמיתיים, מול ה-stub ומול "התשובה הנכונה".
//
//   node tools/claude-real.mjs              → תוכנית + הערכת עלות בלבד. לא מוציא כסף.
//   node tools/claude-real.mjs --go         → הרצה אמיתית, עם תקרת הוצאה קשיחה (ברירת מחדל $15).
//   --max-usd=8                             → תקרה אחרת.
//   --only=moc-10-2026                      → מכרז אחד בלבד.
//
// המפתח נקרא רק מ-server/.env (ANTHROPIC_API_KEY). הוא לא מודפס ולא נשמר בדוח.
// פלט: tools/out/claude-report.html (נפתח בדפדפן) + tools/out/claude-real.json (גולמי).
//
// מה נבדק לכל מכרז (חברת הבדיקה: אוריה בע״מ, פיקטיבית — real/company.json + real/knowledge.json):
//   1. Recall — כל תנאי סף אמיתי (מתויג ידנית) מופיע ברשימת הדרישות שחולצה.
//   2. False Met — בדיקת-סף שאמרה "עומד" כשהאמת אחרת. יעד: 0.
//   3. השער (PASS/CONDITIONAL/HOLD/FAIL) מול השער הצפוי מהאמת.
//   4. "פער מוכח" — תנאי סף שהמנוע הכריע לבדו "לא עומד" (קריטריון ההצלחה של הפיילוט).

import '../src/config.js'; // טוען את server/.env לפני הכול
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as stub from '../src/engine/stub/index.js';
import * as claude from '../src/engine/claude/index.js';
import { setBudget, usageTotals, costUsd, PRICE, modelName, estimateTokens } from '../src/engine/claude/provider.js';
import { thresholdScope } from '../src/lib/tenderSections.js';
import { requirementStatuses, computeGate } from '../src/qualification/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIX = join(__dirname, 'fixtures');
const OUT = join(__dirname, 'out');
const COMPANY = JSON.parse(readFileSync(join(FIX, 'real', 'company.json'), 'utf8'));
const KB = JSON.parse(readFileSync(join(FIX, 'real', 'knowledge.json'), 'utf8'));

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, v] = a.replace(/^--/, '').split('=');
  return [k, v ?? true];
}));
const GO = !!args.go;
const MAX_USD = Number(args['max-usd'] || 15);
// סדר: המכרז שהכי חשוב להוכחה ראשון (משרד התקשורת: פער מוכח צפוי), הגדול ביותר אחרון.
const ORDER = ['moc-10-2026', 'taxes-12-2026', 'taxes-2-2026', 'nahariya-7-25', 'dan-02-26'];
const CASES = ORDER.filter((n) => !args.only || n === args.only).map((name) => ({
  name,
  text: readFileSync(join(FIX, `${name}.tender.txt`), 'utf8'),
  expected: JSON.parse(readFileSync(join(FIX, `${name}.expected.json`), 'utf8')),
}));

// הערכת פלט לקריאה (טוקנים, כולל חשיבה) — שמרני.
const OUT_EST = { parse: 12000, flags: 8000, thresholds: 3000, match: 8000 };

// השער הצפוי נגזר מהאמת: יש not_met → FAIL; אחרת יש unknown → HOLD; אחרת CONDITIONAL.
function expectedGate(es = {}) {
  const v = Object.entries(es).filter(([k]) => !k.startsWith('_')).map(([, s]) => s);
  if (v.includes('not_met')) return 'FAIL';
  if (v.includes('unknown')) return 'HOLD';
  return 'CONDITIONAL';
}

async function countInputTokens(text) {
  // ספירה מדויקת וחינמית דרך ה-API, אם יש מפתח. אחרת — הערכה לפי תווים.
  if (!process.env.ANTHROPIC_API_KEY) return { n: estimateTokens(text), exact: false };
  try {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    const c = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const r = await c.messages.countTokens({ model: modelName(), messages: [{ role: 'user', content: text }] });
    return { n: r.input_tokens, exact: true };
  } catch (e) {
    return { n: estimateTokens(text), exact: false, err: e.message };
  }
}

async function analyze(eng, c) {
  const parsed = await eng.parseTender(c.text);
  const reqs = (parsed.requirements || []).map((r, i) => ({ ...r, id: `R${i}` }));
  const flags = (await eng.checkRedFlags(c.text)).flags || [];
  const checks = (await eng.checkThresholds(thresholdScope(c.text), COMPANY)).checks || [];
  const analysis = await eng.analyzeMatch(reqs, KB);
  const requirements = requirementStatuses(reqs, analysis, checks);
  const gate = computeGate({ checks, requirements });
  return { parsed: { ...parsed, requirements: reqs }, flags, checks, analysis, gate };
}

function score(c, r) {
  const e = c.expected;
  const reqText = r.parsed.requirements.map((x) => (x.text || '').replace(/\s+/g, ' ')).join('\n');
  const missed = (e.real_thresholds || []).filter((t) => !t.keywords.some((k) => reqText.includes(k))).map((t) => t.clause);
  const truth = e.expected_status || {};
  const falseMet = r.checks.filter((ch) => ch.status === 'met' && truth[ch.topic] !== 'met').map((ch) => ch.label);
  const flagLabels = r.flags.map((f) => f.label);
  const flagsMissed = (e.red_flags || []).filter((rf) => !flagLabels.some((l) => l.includes(rf)));
  const notMet = r.gate.items.filter((it) => it.status === 'not_met');
  return {
    reqs: r.parsed.requirements.length,
    recall: `${(e.real_thresholds || []).length - missed.length}/${(e.real_thresholds || []).length}`,
    missed,
    falseMet,
    flags: flagLabels,
    flagsMissed,
    gate: r.gate.status,
    gateReason: r.gate.reason,
    provenGaps: notMet.map((it) => it.label),
    summary: { name: r.parsed.name, issuer: r.parsed.issuer, deadline: r.parsed.deadline, guarantee: r.parsed.guarantee },
  };
}

// ---------- תוכנית + הערכת עלות ----------
console.log(`\n  UC TENDER — Claude engine on real tenders`);
console.log(`  model: ${modelName()}  |  price: $${PRICE.in}/M in, $${PRICE.out}/M out  |  cap: $${MAX_USD}`);
let estUsd = 0;
const plan = [];
for (const c of CASES) {
  const full = await countInputTokens(c.text);
  const scope = estimateTokens(thresholdScope(c.text));
  const inTok = full.n * 2 + scope + 4000; // parse + flags על המסמך המלא; thresholds על הפרק; match קטן
  const outTok = OUT_EST.parse + OUT_EST.flags + OUT_EST.thresholds + OUT_EST.match;
  const usd = costUsd({ input_tokens: inTok, output_tokens: outTok });
  estUsd += usd;
  plan.push({ name: c.name, tokens: full.n, exact: full.exact, usd });
  console.log(`   - ${c.name.padEnd(15)} ${String(full.n).padStart(7)} tokens${full.exact ? '' : ' (est.)'}  ~$${usd.toFixed(2)}`);
}
console.log(`  estimated total: ~$${estUsd.toFixed(2)} (upper estimate; real cost printed at the end)\n`);

if (!GO) {
  console.log('  Dry run only — nothing was sent. To run for real:  node tools/claude-real.mjs --go\n');
  process.exit(0);
}
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('  ERROR: ANTHROPIC_API_KEY missing. Put it in server/.env (see .env.example), then run again.\n');
  process.exit(2);
}
if (estUsd > MAX_USD) {
  console.log(`  Note: estimate ($${estUsd.toFixed(2)}) is above the cap ($${MAX_USD}). The run stops before the call that would cross it.\n`);
}

// ---------- הרצה ----------
setBudget(MAX_USD);
const results = [];
let stopped = null;
for (const c of CASES) {
  process.stdout.write(`  ▸ ${c.name} ... `);
  const before = usageTotals().usd;
  const stubRes = await analyze(stub, c);
  let cl = null, err = null;
  try { cl = await analyze(claude, c); } catch (e) { err = e; }
  const spent = usageTotals().usd - before;
  if (err) {
    console.log(`error: ${err.message}`);
    results.push({ name: c.name, expectedGate: expectedGate(c.expected.expected_status), expectedFlags: c.expected.red_flags || [], stub: score(c, stubRes), claude: null, error: err.message, usd: spent });
    if (err.code === 'BUDGET') { stopped = err.message; break; }
    continue;
  }
  const s = { name: c.name, expectedGate: expectedGate(c.expected.expected_status), expectedFlags: c.expected.red_flags || [], stub: score(c, stubRes), claude: score(c, cl), usd: spent, raw: cl };
  results.push(s);
  console.log(`gate ${s.claude.gate} (expected ${s.expectedGate})  recall ${s.claude.recall}  falseMet ${s.claude.falseMet.length}  $${spent.toFixed(2)}`);
}
const total = usageTotals();
console.log(`\n  spent: $${total.usd.toFixed(2)}  (${total.calls} calls, ${total.input_tokens} in / ${total.output_tokens} out)`);

// ---------- דוח ----------
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'claude-real.json'), JSON.stringify({ when: new Date().toISOString(), model: modelName(), total, stopped, results }, null, 2));

const esc = (s) => String(s ?? '—').replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
const ok = (b) => (b ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>');
const list = (a) => (a && a.length ? a.map(esc).join('<br>') : '—');
const proven = results.filter((r) => r.claude && r.expectedGate === 'FAIL' && r.claude.gate === 'FAIL');
const falseFail = results.filter((r) => r.claude && r.expectedGate !== 'FAIL' && r.claude.gate === 'FAIL');
const anyFalseMet = results.some((r) => r.claude && r.claude.falseMet.length);

const rows = results.map((r) => {
  const s = r.stub, c = r.claude;
  if (!c) return `<section><h2>${esc(r.name)}</h2><p class="bad">שגיאה: ${esc(r.error)}</p></section>`;
  return `<section><h2>${esc(r.name)} <small>${esc(c.summary.name)} · ${esc(c.summary.issuer)}</small></h2>
<table><tr><th>מדד</th><th>stub (חינם)</th><th>Claude</th><th>צפוי</th></tr>
<tr><td>שער</td><td>${esc(s.gate)}</td><td><b>${esc(c.gate)}</b> ${ok(c.gate === r.expectedGate)}<br><small>${esc(c.gateReason)}</small></td><td>${r.expectedGate}</td></tr>
<tr><td>Recall תנאי סף</td><td>${s.recall}</td><td>${c.recall} ${ok(!c.missed.length)}${c.missed.length ? `<br><small>חסרים: ${esc(c.missed.join(', '))}</small>` : ''}</td><td>הכול</td></tr>
<tr><td>False Met</td><td>${s.falseMet.length}</td><td>${c.falseMet.length} ${ok(!c.falseMet.length)}<br><small>${list(c.falseMet)}</small></td><td>0</td></tr>
<tr><td>"לא עומד" שהמנוע הכריע לבד</td><td>${list(s.provenGaps)}</td><td>${list(c.provenGaps)}</td><td>${r.expectedGate === 'FAIL' ? 'לפחות 1' : 'אין'}</td></tr>
<tr><td>דגלים אדומים</td><td>${list(s.flags)}</td><td>${list(c.flags)}${c.flagsMissed.length ? `<br><span class="bad">חסר: ${esc(c.flagsMissed.join(', '))}</span>` : ''}</td><td>${list(r.expectedFlags)}</td></tr>
<tr><td>כרטיס סיכום</td><td colspan="3">מועד: ${esc(c.summary.deadline)} · ערבות: ${esc(c.summary.guarantee)}</td></tr>
<tr><td>עלות</td><td>$0</td><td>$${r.usd.toFixed(2)}</td><td></td></tr>
</table>
<details><summary>כל פריטי השער של Claude (${r.raw.gate.items.length})</summary><ul>${r.raw.gate.items.map((it) => `<li><b>${esc(it.status)}</b> — ${esc(it.label)}</li>`).join('')}</ul></details>
</section>`;
}).join('\n');

const verdict = proven.length
  ? `<p class="ok big">✓ קריטריון הפיילוט הושג: Claude מצא לבד פער מוכח (FAIL נכון) ב-${proven.length} מכרזים: ${proven.map((r) => esc(r.name)).join(', ')}.<br><small>חובה לוודא ידנית שה"לא עומד" נפסל מהסיבה הנכונה (שורת "לא עומד שהמנוע הכריע לבד").</small></p>`
  : `<p class="bad big">✗ קריטריון הפיילוט לא הושג: אין מכרז שבו Claude הגיע לבד ל-FAIL נכון.</p>`;
const warnings = [
  falseFail.length ? `<p class="bad">⚠ FAIL שגוי (המנוע פסל כשהאמת לא FAIL): ${falseFail.map((r) => esc(r.name)).join(', ')} — חובה לבדוק ידנית לפני הצגה ללקוח.</p>` : '',
  anyFalseMet ? '<p class="bad">⚠ יש False Met — "עומד" שגוי. זה הכשל המסוכן ביותר.</p>' : '',
  stopped ? `<p class="bad">⚠ ההרצה נעצרה בתקרת ההוצאה: ${esc(stopped)}</p>` : '',
].join('');

writeFileSync(join(OUT, 'claude-report.html'), `<!doctype html><html dir="rtl" lang="he"><meta charset="utf-8"><title>UC TENDER — מנוע Claude על מכרזים אמיתיים</title>
<style>body{font-family:Arial,sans-serif;max-width:1100px;margin:24px auto;padding:0 16px;color:#222}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border:1px solid #ccc;padding:6px 8px;vertical-align:top;text-align:right}th{background:#f3f3f3}.ok{color:#137a2b}.bad{color:#b3261e}.big{font-size:1.2em;font-weight:bold}small{color:#666}section{margin:28px 0}</style>
<h1>מנוע Claude על 5 מכרזים אמיתיים</h1>
<p>מודל: ${esc(modelName())} · עלות בפועל: <b>$${total.usd.toFixed(2)}</b> (${total.calls} קריאות) · חברת בדיקה: אוריה בע״מ (פיקטיבית) · ${new Date().toLocaleString('he-IL')}</p>
${verdict}${warnings}
${rows}
<p><small>"צפוי" = תיוג ידני ב-tools/fixtures/*.expected.json. נתונים גולמיים: tools/out/claude-real.json</small></p></html>`);
console.log(`  report: ${join(OUT, 'claude-report.html')}\n`);

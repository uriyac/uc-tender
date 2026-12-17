// תקרת ההוצאה של מנוע Claude: קריאה שעלולה לחצות את התקרה לא נשלחת בכלל (בלי רשת).
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('budget cap: call that may cross the cap is blocked before sending', async () => {
  process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || 'test-key-not-real';
  const p = await import('../src/engine/claude/provider.js');
  p.setBudget(0.01); // 1 סנט — כל קריאה עם max_tokens 16K חוצה אותו
  try {
    await assert.rejects(
      p.extract({ system: 's', instruction: 'i', data: 'x'.repeat(1000), schema: { type: 'object' } }),
      (e) => e.code === 'BUDGET',
    );
    assert.equal(p.usageTotals().calls, 0, 'nothing was sent');
  } finally {
    p.setBudget(null);
  }
});

test('cost math: opus-5-5 pricing $4 in / $20 out per million', async () => {
  const p = await import('../src/engine/claude/provider.js');
  if (p.modelName() !== 'claude-opus-5-5') return; // מודל אחר הוגדר ב-.env — המחיר שונה
  assert.equal(p.costUsd({ input_tokens: 1e6, output_tokens: 1e6 }), 24);
});

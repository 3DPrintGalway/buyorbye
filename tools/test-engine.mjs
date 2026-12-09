// Runs every answer combination through the engine and checks links resolve.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = process.argv[2] || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { buildStack, tierRanges, verdictOf } = require(path.join(root, 'public/assets/engine.js'));
const { parseCSV, resolveLink } = await import(path.join(root, 'lib/catalog.mjs'));
const quiz = JSON.parse(readFileSync(path.join(root, 'public/data/quiz.json'), 'utf8'));
const rows = parseCSV(readFileSync(path.join(root, 'public/data/catalog.csv'), 'utf8'));

let problems = 0, combos = 0;
const usage = {};
for (const cat of quiz.categories) {
  for (const g of cat.goal.options) for (const e of quiz.experience.options) for (const t of cat.tiers) for (const p of cat.priority.options) {
    combos++;
    const a = { goal: g.v, experience: e.v, tier: t.v, priority: p.v };
    const st = buildStack(cat, a, rows);
    const want = ((cat.slotsByGoal || {})[g.v] || cat.slots).length;
    if (st.items.length !== want) { problems++; console.log('MISSING', cat.id, JSON.stringify(a), st.items.map(x => x.slot)); }
    for (const x of st.items) usage[x.item.id] = (usage[x.item.id] || 0) + 1;
    if (e.v === 'beginner' && p.v === cat.priority.options[0].v)
      console.log(`${cat.id.padEnd(12)} ${g.v.padEnd(10)} ${t.v.padEnd(8)} €${st.total.min}-${st.total.max}  ${st.items.map(x => x.item.id + (x.tierMatched ? '' : '*')).join(', ')}`);
  }
}
const unused = rows.filter(r => !usage[r.id]).map(r => r.id);
console.log('\ncombos', combos, 'problems', problems, 'unused rows:', unused.join(', ') || 'none');

// link checks
const s1 = { amazonTag: 'test-21', awinPublisherId: '999', awinMerchants: ['36144'] };
const bad = rows.filter(r => r.link && !resolveLink(r.link, s1, r.id));
console.log('unresolvable links:', bad.map(r => r.id).join(', ') || 'none');
const outin = rows.find(r => r.id === 'c-outin-mino');
console.log('OutIn approved ->', resolveLink(outin.link, s1, outin.id));
const bambu = rows.find(r => r.id === 'p-p1s');
console.log('Bambu not approved ->', resolveLink(bambu.link, s1, bambu.id));
console.log('Bambu approved ->', resolveLink(bambu.link, { ...s1, awinMerchants: ['36144', '46345'] }, bambu.id));
console.log('Amazon ->', resolveLink('amzn:Sage Bambino Plus', s1));
console.log('Amazon no tag ->', resolveLink('asin:B0TEST', {}));

// Data integrity: optional slots exist, popular setups resolve, every stack has at least one "Buy".
for (const cat of quiz.categories) {
  const allSlots = new Set([cat.slots, ...Object.values(cat.slotsByGoal || {})].flat());
  for (const o of cat.optional || []) if (!allSlots.has(o)) { problems++; console.log('OPTIONAL SLOT NOT USED', cat.id, o); }
  for (const g of cat.goal.options) for (const e of quiz.experience.options) for (const t of cat.tiers) for (const p of cat.priority.options) {
    const st = buildStack(cat, { goal: g.v, experience: e.v, tier: t.v, priority: p.v }, rows);
    if (!st.items.some((x) => verdictOf(cat, x.slot, x.item) === 'buy')) { problems++; console.log('NO BUY ITEM', cat.id, g.v, t.v, p.v); }
  }
  const r = tierRanges(cat, { goal: cat.goal.options[0].v }, rows);
  if (!(r.starter.min <= r.premium.max)) { problems++; console.log('TIER RANGE ODD', cat.id, JSON.stringify(r)); }
}
for (const st of quiz.setups || []) {
  const cat = quiz.categories.find((c) => c.id === st.answers.c);
  if (!cat) { problems++; console.log('SETUP BAD CATEGORY', st.title); continue; }
  for (const [k, list] of [['goal', cat.goal.options], ['experience', quiz.experience.options], ['tier', cat.tiers], ['priority', cat.priority.options]])
    if (!list.some((o) => o.v === st.answers[k])) { problems++; console.log('SETUP BAD ANSWER', st.title, k); }
}
console.log('integrity checks done, total problems:', problems);
process.exitCode = problems ? 1 : 0;

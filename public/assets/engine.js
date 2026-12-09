/* Stack engine: picks one product per slot from the catalog for a set of quiz answers.
   Works in the browser (window.BOBEngine) and in Node (for testing). */
(function (root) {
  const TIERS = ['starter', 'mid', 'premium'];
  const split = (s) => String(s || '').toLowerCase().split('|').map((x) => x.trim()).filter(Boolean);
  const has = (s, v) => { const l = split(s); return l.includes('any') || l.includes(v); };

  function score(row, a) {
    const goals = split(row.goals);
    let s = 0;
    if (goals.includes(a.goal)) s += 10; else if (goals.includes('any')) s += 6; else return -1;
    if (split(row.priorities).includes(a.priority)) s += 3;
    else if (split(row.priorities).includes('any')) s += 1;
    if (a.experience && has(row.experience || 'any', a.experience)) s += 1;
    return s;
  }

  function pick(rows, cat, slot, a) {
    const pool = rows.filter((r) => r.category === cat.id && r.slot === slot && String(r.featured).toUpperCase() !== 'TRUE');
    const want = TIERS.indexOf(a.tier);
    // Try the chosen tier first, then the nearest tiers.
    const order = [want, want - 1, want + 1, want - 2, want + 2].filter((i) => i >= 0 && i < TIERS.length);
    for (const ti of order) {
      const scored = pool
        .filter((r) => split(r.tiers).includes(TIERS[ti]))
        .map((r) => ({ r, s: score(r, a) }))
        .filter((x) => x.s >= 0)
        .sort((x, y) => y.s - x.s);
      if (scored.length) {
        // Runner-ups in the same tier become "also consider" alternatives (no duplicates by name).
        const alts = [];
        for (const x of scored.slice(1)) {
          if (alts.length >= 2) break;
          if (x.r.name !== scored[0].r.name && !alts.some((a) => a.name === x.r.name)) alts.push(x.r);
        }
        return { item: scored[0].r, tierMatched: ti === want, alts };
      }
    }
    return null;
  }

  function buildStack(cat, answers, rows) {
    const slots = (cat.slotsByGoal && cat.slotsByGoal[answers.goal]) || cat.slots;
    const items = [];
    for (const slot of slots) {
      const p = pick(rows, cat, slot, answers);
      if (p) items.push({ slot, label: (cat.slotLabels && cat.slotLabels[slot]) || slot, ...p });
    }
    let min = 0, max = 0;
    const recurring = [];
    for (const { item } of items) {
      if (item.price_note) { recurring.push(item); continue; }
      min += Number(item.price_min) || 0;
      max += Number(item.price_max) || 0;
    }
    const partners = rows.filter((r) => r.category === cat.id && String(r.featured).toUpperCase() === 'TRUE');
    return { items, total: { min, max }, recurring, partners };
  }

  // Price range of a full stack at each budget level, keeping the other answers.
  // Answers not given yet (e.g. priority, while the user is on the budget question)
  // are varied over every option, so the range covers whatever they pick next.
  function tierRanges(cat, answers, rows, experiences) {
    const pris = answers.priority ? [answers.priority] : cat.priority.options.map((o) => o.v);
    const exps = answers.experience ? [answers.experience] : (experiences || ['beginner']);
    const out = {};
    for (const tier of TIERS) {
      let min = Infinity, max = 0;
      for (const priority of pris) for (const experience of exps) {
        const t = buildStack(cat, { ...answers, tier, priority, experience }, rows).total;
        min = Math.min(min, t.min); max = Math.max(max, t.max);
      }
      out[tier] = { min: min === Infinity ? 0 : min, max };
    }
    return out;
  }

  // Verdict for an item inside a stack:
  //   'bye'  = a "skip it" pick (costs nothing: no link, or named "Skip ...")
  //   'cond' = optional slot for this category ("Worth it if")
  //   'buy'  = essential
  function verdictOf(cat, slot, item) {
    const free = !Number(item.price_min) && !Number(item.price_max);
    if (free && (!item.link || /^skip\b/i.test(item.name))) return 'bye';
    return (cat.optional || []).includes(slot) ? 'cond' : 'buy';
  }

  const api = { buildStack, tierRanges, verdictOf, TIERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BOBEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* Home page: example result, categories, popular setups, newsletter, partner listings.
   Every number shown is computed from the live catalog with the same engine as the quiz. */
(async function () {
  const { esc, list, range } = BOB;
  const [quiz, catalog, s] = await Promise.all([BOB.quiz(), BOB.catalog, BOB.settings]);
  const rows = catalog.rows;
  const byId = Object.fromEntries(quiz.categories.map((c) => [c.id, c]));
  const optionLabel = (opts, v) => (opts.find((o) => o.v === v) || {}).label || '';
  const roundUp = (n) => Math.ceil(n / 50) * 50;
  const VERDICT = { buy: 'Buy', cond: 'Worth it if', bye: 'Bye' };
  const setupUrl = (a) => '/quiz?' + new URLSearchParams(a).toString();

  // ---- categories: primary three as cards, the rest as chips ----
  const primary = quiz.categories.filter((c) => c.primary);
  const others = quiz.categories.filter((c) => !c.primary);
  document.getElementById('cat-grid').innerHTML = primary.map((c) => `
    <a class="cat" href="/quiz?c=${esc(c.id)}" data-cat="${esc(c.id)}">
      <span class="cat-icon">${BOB.icon(c.icon)}</span>
      <span class="cat-title">${esc(c.title)}</span>
      <span class="cat-blurb">${esc(c.blurb)}</span>
      <span class="cat-go">Start the 4-question quiz →</span>
    </a>`).join('');
  document.getElementById('cat-more').innerHTML = others.length ? `<p>Also covered:</p>` + others.map((c) =>
    `<a class="chip-link" href="/quiz?c=${esc(c.id)}" data-cat="${esc(c.id)}">${BOB.icon(c.icon)}${esc(c.title)}</a>`).join('') : '';
  document.querySelectorAll('[data-cat]').forEach((a) => a.addEventListener('click', () => BOB.track('category_select', { category: a.dataset.cat, source: 'home' })));

  // ---- popular setups ----
  const setups = (quiz.setups || []).map((st) => {
    const cat = byId[st.answers.c]; if (!cat) return null;
    const stack = BOBEngine.buildStack(cat, st.answers, rows);
    const v = stack.items.map((x) => BOBEngine.verdictOf(cat, x.slot, x.item));
    return { st, cat, stack, buys: v.filter((x) => x === 'buy').length, extras: v.filter((x) => x !== 'buy').length };
  }).filter(Boolean);
  document.getElementById('setup-grid').innerHTML = setups.map(({ st, cat, stack, buys, extras }) => `
    <a class="setup" href="${esc(setupUrl(st.answers))}" data-setup="${esc(st.title)}">
      <span class="eyebrow" style="margin:0">${BOB.icon(cat.icon)} ${esc(cat.short)}</span>
      <h3>${esc(st.title)}</h3>
      <span class="setup-total">${range(stack.total.min, stack.total.max)}</span>
      <p class="muted small" style="margin:0">${esc(st.blurb)}</p>
      <ul class="setup-meta">
        <li>${esc(optionLabel(quiz.experience.options, st.answers.experience))} experience</li>
        <li>${esc(optionLabel(cat.tiers, st.answers.tier))} budget</li>
        <li>${buys} to buy${extras ? ` · ${extras} optional or skip` : ''}</li>
      </ul>
      <span class="setup-go">See the full setup →</span>
    </a>`).join('');
  document.querySelectorAll('[data-setup]').forEach((a) => a.addEventListener('click', () => BOB.track('setup_open', { setup: a.dataset.setup, source: 'home' })));

  // ---- example result in the hero (first popular setup) ----
  const ex = setups[0];
  const demo = document.getElementById('demo');
  if (ex) {
    const ranges = BOBEngine.tierRanges(ex.cat, { goal: ex.st.answers.goal, experience: ex.st.answers.experience }, rows);
    const next = { starter: 'mid', mid: 'premium' }[ex.st.answers.tier];
    demo.innerHTML = `
      <div class="demo-top">
        <div><p class="demo-label">Example result</p><p class="demo-title">${esc(ex.st.title)}</p></div>
        <span class="etag">${esc(optionLabel(ex.cat.tiers, ex.st.answers.tier))} budget</span>
      </div>
      <ul class="demo-list">
        ${ex.stack.items.map(({ item, label, slot }) => {
          const v = BOBEngine.verdictOf(ex.cat, slot, item);
          return `<li><span class="vbadge ${v}">${VERDICT[v]}</span><span class="nm">${esc(item.name)}<span class="sl">${esc(label)}</span></span><span class="pr">${range(item.price_min, item.price_max)}</span></li>`;
        }).join('')}
      </ul>
      <div class="demo-sum">
        <div><span>This setup</span><strong>${range(ex.stack.total.min, ex.stack.total.max)}</strong></div>
        ${next ? `<div><span>${esc(optionLabel(ex.cat.tiers, next))} level starts at</span><strong>${BOB.euro(ranges[next].min)}</strong></div>` : ''}
      </div>
      <p class="demo-foot small muted">Typical prices, checked against retailers when the list was last updated. <a class="text-link" href="${esc(setupUrl(ex.st.answers))}">Open this setup →</a></p>`;
  }

  // ---- The BuyOrBye Brief (only when a real email provider is connected) ----
  if (s.newsletterFormAction) {
    document.getElementById('brief-wrap').hidden = false;
    document.getElementById('brief').innerHTML = `
      <div class="brief">
        <div><h2>The BuyOrBye Brief</h2><p class="muted" style="margin:0">The gear worth buying, the products worth skipping and the best verified deals. One short email, no spam.</p></div>
        <form method="post" action="${esc(s.newsletterFormAction)}" target="_blank" data-newsletter>
          <label class="visually-hidden" for="brief-email">Email address</label>
          <div class="row"><input id="brief-email" type="email" required name="${esc(s.newsletterEmailField || 'email')}" placeholder="you@example.ie" autocomplete="email"><button class="btn" type="submit">Subscribe</button></div>
          <label class="small consent-check"><input type="checkbox" required> <span>I agree to receive the BuyOrBye Brief by email. Unsubscribe any time. See the <a href="/privacy">privacy policy</a>.</span></label>
        </form>
      </div>`;
    document.querySelector('[data-newsletter]').addEventListener('submit', () => BOB.track('newsletter_submit', { source: 'home' }));
  }

  // ---- paid partner listings ----
  const partners = rows.filter((r) => String(r.featured).toUpperCase() === 'TRUE');
  const box = document.getElementById('partner-grid');
  if (!partners.length) {
    box.innerHTML = `<div class="partner-empty"><p><strong>No partner listings yet.</strong> Sell gear for makers, desk workers or creators? Your product could appear here, clearly labelled as sponsored.</p><a class="btn btn-ghost" href="/promote">Promote your product</a></div>`;
    return;
  }
  const cards = await Promise.all(partners.map(async (p) => {
    const href = await BOB.linkFor(p, false);
    return `<article class="item partner"><span class="badge">Sponsored · ${esc((byId[p.category] || {}).short || '')}</span>
      <h3 class="item-name">${esc(p.name)}</h3><p>${list(p.why_buy).map(esc).join(' ')}</p>
      ${href ? `<a class="btn btn-ghost" href="${esc(href)}" target="_blank" rel="sponsored nofollow noopener">Visit ${esc(p.retailer || 'partner')} ↗</a>` : ''}</article>`;
  }));
  box.innerHTML = cards.join('');
})();

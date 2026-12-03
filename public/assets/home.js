/* Home page: category cards and paid partner listings. */
(async function () {
  const { esc, list } = BOB;
  const quiz = await BOB.quiz();
  document.getElementById('cat-grid').innerHTML = quiz.categories.map((c, i) => `
    <a class="cat" href="/quiz?c=${esc(c.id)}">
      <span class="cat-num">${String(i + 1).padStart(2, '0')}</span>
      <span class="cat-icon">${BOB.icon(c.icon)}</span>
      <span class="cat-title">${esc(c.title)}</span>
      <span class="cat-blurb">${esc(c.blurb)}</span>
      <span class="cat-go">Start the 60-second quiz →</span>
    </a>`).join('');

  const catalog = await BOB.catalog;
  const partners = catalog.rows.filter((r) => String(r.featured).toUpperCase() === 'TRUE');
  const box = document.getElementById('partner-grid');
  if (!partners.length) {
    box.innerHTML = `<div class="partner-empty"><p><strong>No partner listings yet.</strong> Sell gear for makers, desk workers, creators or coffee lovers? Your product could sit here, clearly labelled as sponsored.</p><a class="btn" href="/promote">Promote your product</a></div>`;
    return;
  }
  const names = Object.fromEntries(quiz.categories.map((c) => [c.id, c.short]));
  const cards = await Promise.all(partners.map(async (p) => {
    const href = await BOB.linkFor(p, false);
    return `<article class="item partner"><span class="badge">Sponsored · ${esc(names[p.category] || '')}</span>
      <h3 class="item-name">${esc(p.name)}</h3><p>${list(p.why_buy).map(esc).join(' ')}</p>
      ${href ? `<a class="btn btn-ghost" href="${esc(href)}" target="_blank" rel="sponsored nofollow noopener">Visit ${esc(p.retailer || 'partner')} ↗</a>` : ''}</article>`;
  }));
  box.innerHTML = cards.join('');
})();

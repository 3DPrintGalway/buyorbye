/* Quiz page: 4 questions, then a personalised purchasing report.
   Answers live in the URL (shareable); browser Back steps through questions. */
(async function () {
  const { esc, range, list } = BOB;
  const app = document.getElementById('app');
  const params = new URLSearchParams(location.search);
  const [quiz, catalog, s] = await Promise.all([BOB.quiz(), BOB.catalog, BOB.settings]);
  const cat = quiz.categories.find((c) => c.id === params.get('c'));
  if (!cat) { location.replace('/#start'); return; }
  const rows = catalog.rows;

  document.title = `${cat.title} setup finder · BuyOrBye`;
  const setMeta = (sel, attr, val) => { let el = document.querySelector(sel); if (!el) { el = document.createElement(sel.startsWith('link') ? 'link' : 'meta'); if (sel.startsWith('link')) el.rel = 'canonical'; else el.name = 'description'; document.head.appendChild(el); } el.setAttribute(attr, val); };
  setMeta('link[rel="canonical"]', 'href', `https://buyorbye.ie/quiz?c=${cat.id}`);
  setMeta('meta[name="description"]', 'content', `${cat.blurb} Answer 4 questions and get a costed ${cat.short.toLowerCase()} setup with honest Buy and Bye verdicts.`);

  const questions = [
    { key: 'goal', q: cat.goal.q, options: cat.goal.options },
    quiz.experience,
    { key: 'tier', q: quiz.budgetQuestion || "What's your budget?", options: cat.tiers },
    { key: 'priority', q: cat.priority.q, options: cat.priority.options },
  ];
  const answers = {};
  for (const q of questions) {
    const v = params.get(q.key);
    if (v && q.options.some((o) => o.v === v)) answers[q.key] = v;
  }
  const label = (key) => questions.find((q) => q.key === key).options.find((o) => o.v === answers[key])?.label || '';
  const firstOpen = () => questions.findIndex((q) => !answers[q.key]);
  const urlFor = (extra) => '?' + new URLSearchParams({ c: cat.id, ...answers, ...(extra || {}) }).toString();
  let started = Object.keys(answers).length > 0;

  window.addEventListener('popstate', (e) => {
    const st = e.state || {};
    // Restore the answers that were in the URL at that point.
    const p = new URLSearchParams(location.search);
    for (const q of questions) { const v = p.get(q.key); if (v) answers[q.key] = v; else delete answers[q.key]; }
    if (st.view === 'results' && firstOpen() === -1) showResults(false);
    else renderStep(typeof st.step === 'number' ? st.step : Math.max(0, firstOpen()));
  });

  let step = firstOpen();
  if (step === -1) { history.replaceState({ view: 'results' }, '', urlFor()); showResults(false); }
  else { history.replaceState({ step }, '', urlFor()); renderStep(step); }

  function priceHints() {
    // Live price range per budget level, from the real catalog.
    if (!answers.goal) return {};
    const r = BOBEngine.tierRanges(cat, { goal: answers.goal, experience: answers.experience }, rows);
    return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, range(v.min, v.max)]));
  }

  function renderStep(i) {
    step = i;
    const q = questions[step];
    const hints = q.key === 'tier' ? priceHints() : {};
    app.innerHTML = `
      <section class="quiz wrap-narrow quiz-step">
        <p class="eyebrow">${BOB.icon(cat.icon)} ${esc(cat.title)}</p>
        <ol class="progress" aria-hidden="true">${questions.map((_, k) => `<li class="${k <= step ? 'on' : ''}"></li>`).join('')}</ol>
        <p class="muted small">Question ${step + 1} of ${questions.length}</p>
        <h1 class="quiz-q" tabindex="-1">${esc(q.q)}</h1>
        <div class="options" role="group" aria-label="${esc(q.q)}">
          ${q.options.map((o) => `
            <button type="button" class="option" aria-pressed="${answers[q.key] === o.v}" data-v="${esc(o.v)}">
              <span class="option-text"><span class="option-label">${esc(o.label)}</span><span class="option-hint">${esc(o.hint || '')}</span></span>
              ${hints[o.v] ? `<span class="option-price" aria-label="Typical setup price ${esc(hints[o.v])}">${esc(hints[o.v])}</span>` : ''}
            </button>`).join('')}
        </div>
        ${q.key === 'tier' && answers.goal ? '<p class="small muted" style="margin-top:12px">Prices are the typical cost of the whole setup at each level, based on your answers so far.</p>' : ''}
        <div class="quiz-nav">
          ${step > 0 ? '<button type="button" class="btn btn-ghost" data-back>← Back</button>' : '<a class="btn btn-ghost" href="/#start">← All categories</a>'}
          ${firstOpen() === -1 ? '<button type="button" class="btn btn-ghost" data-results>See my setup</button>' : ''}
        </div>
      </section>`;
    app.querySelector('.quiz-q').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    app.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => {
      if (!started) { started = true; BOB.track('quiz_start', { category: cat.id }); }
      answers[q.key] = b.dataset.v;
      BOB.track('quiz_step', { category: cat.id, step: step + 1, question: q.key, answer: b.dataset.v });
      const next = firstOpen();
      const after = next === -1 ? -1 : (step < questions.length - 1 && !answers[questions[step + 1].key] ? step + 1 : next);
      if (after === -1) { history.pushState({ view: 'results' }, '', urlFor()); showResults(true); }
      else { history.pushState({ step: after }, '', urlFor()); renderStep(after); }
    }));
    app.querySelector('[data-back]')?.addEventListener('click', () => history.back());
    app.querySelector('[data-results]')?.addEventListener('click', () => { history.pushState({ view: 'results' }, '', urlFor()); showResults(false); });
  }

  async function showResults(fresh) {
    app.innerHTML = '<div class="wrap loading" role="status">Building your setup…</div>';
    const stack = BOBEngine.buildStack(cat, answers, rows);
    if (!stack.items.length) {
      app.innerHTML = `<section class="wrap page"><h1>Sorry, no setup found</h1><p class="muted">We couldn't match products to these answers. Try a different budget or goal.</p><a class="btn" href="/quiz?c=${esc(cat.id)}">Start again</a></section>`;
      return;
    }
    if (fresh) BOB.track('quiz_complete', { category: cat.id, ...answers });
    BOB.track('recommendation_view', { category: cat.id, tier: answers.tier });

    const allItems = stack.items.flatMap((x) => [x.item, ...x.alts]);
    const linkMap = Object.fromEntries(await Promise.all(allItems.map(async (it) => [it.id, await BOB.linkFor(it, false)])));
    const absLinks = await Promise.all(stack.items.map(({ item }) => BOB.linkFor(item, true)));
    const isFree = (item) => !Number(item.price_min) && !Number(item.price_max);
    const shopName = (r) => String(r || '').replace(/\s*\(.*\)$/, '');
    const isAmazon = (item) => /^(amzn|asin):/.test(item.link || '');
    const priceRange = (item) => (!Number(item.price_min) && Number(item.price_max)) ? `Free–${BOB.euro(item.price_max)}` : range(item.price_min, item.price_max);
    const isSub = (item) => /month/i.test(item.price_note || '');
    const VERDICT = { buy: 'Buy', cond: 'Worth it if', bye: 'Bye' };
    const evidence = (item) => /tested/i.test(item.evidence || '') ? 'Hands-on tested' : 'Research-based';

    const cta = (item, href, cls) => {
      if (!href) return `<span class="no-link">${item.retailer === 'Local roaster' ? 'Buy local. No link, no commission.' : 'Nothing to buy here.'}</span>`;
      const retailer = item.retailer && item.retailer !== '—' ? shopName(item.retailer) : '';
      const text = isFree(item) ? `Get ${esc(shopName(item.name))}`
        : isSub(item) ? `See plans${retailer ? ' at ' + esc(retailer) : ''}`
        : isAmazon(item) ? "Check today's price at Amazon"
        : `Check price${retailer ? ' at ' + esc(retailer) : ''}`;
      return `<a class="btn ${cls}" href="${esc(href)}" target="_blank" rel="sponsored nofollow noopener" data-go="${esc(item.id)}" data-retailer="${esc(retailer)}" data-network="${BOB.network(item.link)}">${text} ↗</a>`;
    };

    const card = ({ item, label: slotLabel, slot, alts, tierMatched }) => {
      const v = BOBEngine.verdictOf(cat, slot, item);
      const free = isFree(item);
      const price = free ? (linkMap[item.id] ? 'Free' : '€0')
        : priceRange(item) + (item.price_note ? ` <span class="muted">${esc(item.price_note)}</span>` : '');
      const altHtml = alts.length ? `<div class="alts"><h4>Also consider</h4><ul>${alts.map((a) => `
          <li><span>${linkMap[a.id] ? `<a href="${esc(linkMap[a.id])}" target="_blank" rel="sponsored nofollow noopener" data-go="${esc(a.id)}" data-retailer="${esc(shopName(a.retailer))}" data-network="${BOB.network(a.link)}">${esc(a.name)} ↗</a>` : esc(a.name)}</span>
          <span class="muted">${isFree(a) ? 'Free' : priceRange(a)}${a.why_buy ? ' · ' + esc(list(a.why_buy)[0]) : ''}</span></li>`).join('')}</ul></div>` : '';
      return `
        <article class="item">
          <div class="item-head">
            <div class="item-tags"><span class="vbadge ${v}">${VERDICT[v]}</span><span class="slot">${esc(slotLabel)}</span><span class="etag">${evidence(item)}</span></div>
            <span class="price">${price}${free ? '' : '<small>typical price</small>'}</span>
          </div>
          <h3 class="item-name">${esc(item.name)}</h3>
          ${tierMatched ? '' : `<p class="small muted">No ${esc(label('tier'))} option for this step, so this is the closest level.</p>`}
          <div class="verdicts">
            <div class="verdict buy"><h3>Why buy</h3><ul>${list(item.why_buy).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
            <div class="verdict bye"><h3>Why bye</h3><ul>${list(item.why_bye).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          </div>
          <div class="item-foot">${cta(item, linkMap[item.id], v === 'buy' ? 'btn-buy' : 'btn-ghost')}
            ${/^https?:\/\//i.test(item.video || '') ? `<a class="btn btn-ghost" href="${esc(item.video)}" target="_blank" rel="noopener" data-video="${esc(item.id)}">▶ Watch our take</a>` : ''}
            ${String(item.retailer || '').includes('(') && linkMap[item.id] ? `<span class="small muted">${esc(item.retailer)}</span>` : ''}
          </div>
          ${altHtml}
        </article>`;
    };

    const groups = { buy: [], cond: [], bye: [] };
    for (const x of stack.items) groups[BOBEngine.verdictOf(cat, x.slot, x.item)].push(x);
    const groupMeta = {
      buy: ['Buy', 'The essentials for this setup'],
      cond: ['Worth it if', 'Optional: add these when the reason fits you'],
      bye: ['Bye', "Skip these: you don't need to spend here yet"],
    };
    const groupHtml = Object.entries(groups).filter(([, g]) => g.length).map(([k, g]) => `
      <h2 class="group-h"><span class="vbadge ${k}">${groupMeta[k][0]}</span> ${groupMeta[k][1]} <span class="count">${g.length}</span></h2>
      <div class="items">${g.map(card).join('')}</div>`).join('');

    // Price of the same setup at each budget level (only the budget changes).
    const ranges = BOBEngine.tierRanges(cat, { goal: answers.goal, experience: answers.experience, priority: answers.priority }, rows);
    const top = Math.max(...Object.values(ranges).map((r) => r.max)) || 1;
    const essentialsOnly = groups.buy.reduce((a, x) => ({ min: a.min + (x.item.price_note ? 0 : Number(x.item.price_min) || 0), max: a.max + (x.item.price_note ? 0 : Number(x.item.price_max) || 0) }), { min: 0, max: 0 });
    const tierLabel = (v) => cat.tiers.find((t) => t.v === v)?.label || v;
    const cheaper = answers.tier !== 'starter' ? ranges.starter : null;
    const budgetNote = cheaper
      ? `The ${esc(tierLabel('starter'))} version of this setup costs ${range(cheaper.min, cheaper.max)}. Pay the difference only if the reasons in each "Why buy" matter to you.`
      : `Stepping up to ${esc(tierLabel('mid'))} would cost ${range(ranges.mid.min, ranges.mid.max)} in total.`;
    const budget = `
      <section class="budget" aria-labelledby="budget-h">
        <h2 id="budget-h">What this setup costs at each budget level</h2>
        <ul class="tiers">${cat.tiers.map((t) => `
          <li class="${t.v === answers.tier ? 'you' : ''}"><span>${esc(t.label)}${t.v === answers.tier ? ' <span class="visually-hidden">(your choice)</span>' : ''}</span>
            <span class="bar" aria-hidden="true"><i style="width:${Math.max(4, Math.round((ranges[t.v].max / top) * 100))}%"></i></span>
            <span class="amt">${range(ranges[t.v].min, ranges[t.v].max)}</span></li>`).join('')}
        </ul>
        ${groups.cond.length || groups.bye.length ? `<p class="budget-note"><strong>Essentials only: ${range(essentialsOnly.min, essentialsOnly.max)}.</strong> Start there and add the "Worth it if" items later.</p>` : ''}
        <p class="budget-note muted">${budgetNote}</p>
      </section>`;

    const partnerCards = stack.partners.length ? `
      <section class="partners" aria-label="Sponsored">
        <p class="eyebrow">Partner pick · Sponsored</p>
        ${(await Promise.all(stack.partners.map(async (p) => {
          const href = await BOB.linkFor(p, false);
          return `<article class="item partner"><span class="badge">Sponsored</span><h3 class="item-name">${esc(p.name)}</h3>
            <p>${list(p.why_buy).map(esc).join(' ')}</p>
            ${href ? `<a class="btn btn-ghost" href="${esc(href)}" target="_blank" rel="sponsored nofollow noopener" data-go="${esc(p.id)}" data-network="${BOB.network(p.link)}">Visit ${esc(p.retailer || 'partner')} ↗</a>` : ''}</article>`;
        }))).join('')}
      </section>` : '';

    const newsletter = s.newsletterFormAction ? `
      <form class="newsletter no-print" method="post" action="${esc(s.newsletterFormAction)}" target="_blank" data-newsletter>
        <h2 style="font-size:1.3rem">The BuyOrBye Brief</h2>
        <p class="small muted">The gear worth buying, the products worth skipping and the best verified deals. Unsubscribe in one click.</p>
        <label class="visually-hidden" for="nl-email">Email address</label>
        <div class="row"><input id="nl-email" type="email" required name="${esc(s.newsletterEmailField || 'email')}" placeholder="you@example.ie" autocomplete="email"><button class="btn" type="submit">Subscribe</button></div>
        <label class="small consent-check"><input type="checkbox" required> <span>I agree to receive emails from BuyOrBye. See the <a href="/privacy">privacy policy</a>.</span></label>
      </form>` : '';

    const recurring = stack.recurring.length
      ? `<p class="small muted">Not included in the total: ${stack.recurring.map((r) => `${esc(r.name)} (${priceRange(r)} ${esc(r.price_note)})`).join(', ')}.</p>` : '';

    app.innerHTML = `
      <section class="results wrap">
        <div class="report-head">
          <div>
            <p class="eyebrow">${BOB.icon(cat.icon)} Your ${esc(cat.short)} setup</p>
            <h1>${esc(label('goal'))}, ${esc(label('tier')).toLowerCase()} budget</h1>
            <span class="total-label">Estimated total</span>
            <span class="total-value">${range(stack.total.min, stack.total.max)}</span>
            ${recurring}
            <ul class="chips" aria-label="Your answers (select one to change it)">
              ${questions.map((q, i) => `<li><button type="button" data-edit="${i}" aria-label="Change answer: ${esc(label(q.key))}">${esc(label(q.key))}</button></li>`).join('')}
            </ul>
            <div class="actions no-print">
              <button class="btn" type="button" data-act="share">Share my setup</button>
              <button class="btn btn-ghost" type="button" data-act="copy">Copy list</button>
              <button class="btn btn-ghost" type="button" data-act="print">Save as PDF</button>
              <button class="btn btn-ghost" type="button" data-act="email">Email it to me</button>
            </div>
            <p class="small muted disclosure"><strong>How we make money:</strong> "Check price" buttons are affiliate links. If you buy, we may earn a small commission at no extra cost to you. Prices are typical prices, not live offers, so always check the retailer. <a href="/methodology">How we pick</a></p>
          </div>
          ${budget}
        </div>
        ${groupHtml}
        <aside class="tip"><strong>Tip:</strong> ${esc(cat.tips[answers.experience] || '')}</aside>
        ${s.stripeTipLink ? `<aside class="tipjar no-print"><p><strong>Saved you from a bad buy?</strong> BuyOrBye is a one-person project. A coffee helps keep it going.</p><a class="btn" href="${esc(s.stripeTipLink)}" target="_blank" rel="noopener" data-tip>☕ Buy me a coffee</a></aside>` : ''}
        ${partnerCards}
        ${newsletter}
        <div class="restart no-print">
          <a class="btn btn-ghost" href="/quiz?c=${esc(cat.id)}">Start again</a>
          <a class="btn btn-ghost" href="/#start">Try another category</a>
        </div>
      </section>`;
    window.scrollTo({ top: 0 });

    app.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', () =>
      BOB.track('affiliate_click', { item_id: a.dataset.go, category: cat.id, retailer: a.dataset.retailer || '', affiliate_network: a.dataset.network || '', tier: answers.tier })));
    app.querySelectorAll('[data-video]').forEach((a) => a.addEventListener('click', () =>
      BOB.track('video_click', { item_id: a.dataset.video, category: cat.id })));
    app.querySelector('[data-newsletter]')?.addEventListener('submit', () => BOB.track('newsletter_submit', { source: 'results', category: cat.id }));
    app.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.edit);
      BOB.track('answer_edit', { category: cat.id, question: questions[i].key });
      history.pushState({ step: i }, '', urlFor()); renderStep(i);
    }));

    const shareUrl = location.origin + location.pathname + urlFor();
    const asText = () => [
      `My BuyOrBye ${cat.short} setup (${range(stack.total.min, stack.total.max)}, typical prices)`, '',
      ...stack.items.map(({ item, label: l, slot }, i) =>
        `${i + 1}. [${VERDICT[BOBEngine.verdictOf(cat, slot, item)]}] ${l}: ${item.name} (${isFree(item) ? (absLinks[i] ? 'free' : '€0') : priceRange(item) + (item.price_note ? ' ' + item.price_note : '')})${absLinks[i] ? '\n   ' + absLinks[i] : ''}`),
      '', `Full breakdown: ${shareUrl}`,
    ].join('\n');

    app.querySelector('.actions').addEventListener('click', async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (!act) return;
      BOB.track('setup_share', { category: cat.id, method: act });
      if (act === 'copy') {
        try { await navigator.clipboard.writeText(asText()); BOB.toast('List copied'); } catch { prompt('Copy your setup:', asText()); }
      } else if (act === 'print') {
        window.print();
      } else if (act === 'email') {
        location.href = `mailto:?subject=${encodeURIComponent('My BuyOrBye setup')}&body=${encodeURIComponent(asText())}`;
      } else if (act === 'share') {
        if (navigator.share) { try { await navigator.share({ title: `My BuyOrBye ${cat.short} setup`, url: shareUrl }); } catch { /* cancelled */ } }
        else { try { await navigator.clipboard.writeText(shareUrl); BOB.toast('Link copied'); } catch { prompt('Copy this link:', shareUrl); } }
      }
    });
  }
})();

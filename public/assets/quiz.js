/* Quiz page: 4 questions, then a costed stack with honest Buy / Bye notes. */
(async function () {
  const { esc, range, list } = BOB;
  const app = document.getElementById('app');
  const params = new URLSearchParams(location.search);
  const quiz = await BOB.quiz();
  const cat = quiz.categories.find((c) => c.id === params.get('c'));
  if (!cat) { location.replace('/#categories'); return; }

  document.title = `${cat.title} stack finder · BuyOrBye`;
  const questions = [
    { key: 'goal', q: cat.goal.q, options: cat.goal.options },
    quiz.experience,
    { key: 'tier', q: "What's your budget for the whole setup?", options: cat.tiers },
    { key: 'priority', q: cat.priority.q, options: cat.priority.options },
  ];
  const answers = {};
  for (const q of questions) {
    const v = params.get(q.key);
    if (v && q.options.some((o) => o.v === v)) answers[q.key] = v;
  }

  let step = questions.findIndex((q) => !answers[q.key]);
  if (step === -1) return showResults(false);
  renderStep();

  function renderStep() {
    const q = questions[step];
    app.innerHTML = `
      <section class="quiz wrap-narrow">
        <p class="eyebrow">${BOB.icon(cat.icon)} ${esc(cat.title)}</p>
        <div class="progress" role="progressbar" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${step + 1}" aria-label="Question ${step + 1} of 4">
          ${questions.map((_, i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}
        </div>
        <p class="muted small">Question ${step + 1} of ${questions.length}</p>
        <h1 class="quiz-q" tabindex="-1">${esc(q.q)}</h1>
        <div class="options">
          ${q.options.map((o) => `
            <button type="button" class="option ${answers[q.key] === o.v ? 'selected' : ''}" data-v="${esc(o.v)}">
              <span class="option-label">${esc(o.label)}</span>
              <span class="option-hint">${esc(o.hint || '')}</span>
            </button>`).join('')}
        </div>
        <div class="quiz-nav">
          ${step > 0 ? '<button type="button" class="btn btn-ghost" data-back>← Back</button>' : '<a class="btn btn-ghost" href="/#categories">← All categories</a>'}
        </div>
      </section>`;
    app.querySelector('.quiz-q').focus({ preventScroll: true });
    app.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => {
      answers[q.key] = b.dataset.v;
      if (step < questions.length - 1) { step++; renderStep(); window.scrollTo({ top: 0 }); }
      else showResults(true);
    }));
    const back = app.querySelector('[data-back]');
    if (back) back.addEventListener('click', () => { step--; renderStep(); });
  }

  async function showResults(fresh) {
    app.innerHTML = '<div class="wrap loading">Building your stack…</div>';
    const [catalog, s] = await Promise.all([BOB.catalog, BOB.settings]);
    const stack = BOBEngine.buildStack(cat, answers, catalog.rows);

    const url = new URL(location.href);
    url.search = new URLSearchParams({ c: cat.id, ...answers }).toString();
    history.replaceState(null, '', url);
    if (fresh) BOB.track('quiz_complete', { category: cat.id, ...answers });
    BOB.track('stack_view', { category: cat.id });

    const label = (key) => questions.find((q) => q.key === key).options.find((o) => o.v === answers[key])?.label || '';
    const links = await Promise.all(stack.items.map(({ item }) => BOB.linkFor(item, false)));
    const absLinks = await Promise.all(stack.items.map(({ item }) => BOB.linkFor(item, true)));
    const isFree = (item) => !Number(item.price_min) && !Number(item.price_max);
    const shopName = (r) => String(r || '').replace(/\s*\(.*\)$/, '');
    const priceRange = (item) => (!Number(item.price_min) && Number(item.price_max)) ? `Free–${BOB.euro(item.price_max)}` : range(item.price_min, item.price_max);
    const isSub = (item) => /month/i.test(item.price_note || '');

    const cards = stack.items.map(({ item, label: slotLabel }, i) => {
      const free = isFree(item);
      const price = free ? (links[i] ? 'Free' : '€0 · skip it')
        : priceRange(item) + (item.price_note ? ` <span class="muted">${esc(item.price_note)}</span>` : '');
      const retailer = item.retailer && item.retailer !== '—' ? item.retailer : '';
      let cta;
      if (links[i]) {
        const text = free ? `Get ${esc(shopName(item.name))}` : isSub(item) ? `See plans${retailer ? ' at ' + esc(shopName(retailer)) : ''}` : `Check price${retailer ? ' at ' + esc(shopName(retailer)) : ''}`;
        cta = `<a class="btn btn-buy" href="${esc(links[i])}" target="_blank" rel="sponsored nofollow noopener" data-go="${esc(item.id)}">${text} ↗</a>`;
      } else {
        cta = `<span class="no-link">${item.retailer === 'Local roaster' ? 'Buy local. No link, no commission.' : 'Nothing to buy here.'}</span>`;
      }
      const video = /^https?:\/\//i.test(item.video || '')
        ? `<a class="btn btn-ghost" href="${esc(item.video)}" target="_blank" rel="noopener" data-video="${esc(item.id)}">▶ Watch our take</a>` : '';
      return `
        <article class="item">
          <div class="item-head">
            <span class="slot">${String(i + 1).padStart(2, '0')} · ${esc(slotLabel)}</span>
            <span class="price">${price}</span>
          </div>
          <h3 class="item-name">${esc(item.name)}</h3>
          <div class="verdicts">
            <div class="verdict buy"><h4>Why buy</h4><ul>${list(item.why_buy).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
            <div class="verdict bye"><h4>Why bye</h4><ul>${list(item.why_bye).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
          </div>
          <div class="item-foot">${cta}${video}${retailer.includes('(') && links[i] ? `<span class="small muted">${esc(retailer)}</span>` : ''}</div>
        </article>`;
    }).join('');

    const partnerCards = stack.partners.length ? `
      <section class="partners">
        <p class="eyebrow">Partner pick · Sponsored</p>
        ${await Promise.all(stack.partners.map(async (p) => {
          const href = await BOB.linkFor(p, false);
          return `<article class="item partner"><span class="badge">Sponsored</span><h3 class="item-name">${esc(p.name)}</h3>
            <p>${list(p.why_buy).map(esc).join(' ')}</p>
            ${href ? `<a class="btn btn-ghost" href="${esc(href)}" target="_blank" rel="sponsored nofollow noopener">Visit ${esc(p.retailer || 'partner')} ↗</a>` : ''}</article>`;
        })).then((a) => a.join(''))}
      </section>` : '';

    const newsletter = s.newsletterFormAction ? `
      <form class="newsletter no-print" method="post" action="${esc(s.newsletterFormAction)}" target="_blank">
        <h3>Get new stacks and price-drop alerts</h3>
        <p class="small muted">About one email a month. Unsubscribe in one click.</p>
        <div class="row"><input type="email" required name="${esc(s.newsletterEmailField || 'email')}" placeholder="you@example.ie" aria-label="Email address"><button class="btn" type="submit">Subscribe</button></div>
        <label class="small consent-check"><input type="checkbox" required> I agree to receive emails from BuyOrBye. See the <a href="/privacy">privacy policy</a>.</label>
      </form>` : '';

    const recurring = stack.recurring.length
      ? `<p class="small muted">Not included in the total: ${stack.recurring.map((r) => `${esc(r.name)} (${priceRange(r)} ${esc(r.price_note)})`).join(', ')}.</p>` : '';

    app.innerHTML = `
      <section class="results wrap">
        <div class="results-head">
          <p class="eyebrow">${BOB.icon(cat.icon)} Your ${esc(cat.short)} stack</p>
          <div class="total">
            <span class="total-label">Estimated total</span>
            <span class="total-value">${range(stack.total.min, stack.total.max)}</span>
          </div>
          <ul class="chips" aria-label="Your answers">
            ${['goal', 'experience', 'tier', 'priority'].map((k) => `<li>${esc(label(k))}</li>`).join('')}
          </ul>
          ${recurring}
          <div class="actions no-print">
            <button class="btn" type="button" data-act="copy">Copy my stack</button>
            <button class="btn btn-ghost" type="button" data-act="print">Save as PDF</button>
            <button class="btn btn-ghost" type="button" data-act="email">Email it to me</button>
            <button class="btn btn-ghost" type="button" data-act="share">Share link</button>
          </div>
          <p class="small muted disclosure">Prices are typical ranges and change often. "Check price" links may be affiliate links: we may earn a small commission at no cost to you.</p>
        </div>
        <div class="items">${cards}</div>
        <aside class="tip"><strong>Tip:</strong> ${esc(cat.tips[answers.experience] || '')}</aside>
        ${s.stripeTipLink ? `<aside class="tipjar no-print"><p><strong>Saved you from a bad buy?</strong> BuyOrBye is independent and ad-free. A coffee keeps it that way.</p><a class="btn" href="${esc(s.stripeTipLink)}" target="_blank" rel="noopener" data-tip>☕ Buy me a coffee</a></aside>` : ''}
        ${partnerCards}
        ${newsletter}
        <div class="restart no-print">
          <a class="btn btn-ghost" href="/quiz?c=${esc(cat.id)}">Start again</a>
          <a class="btn btn-ghost" href="/#categories">Try another category</a>
        </div>
      </section>`;
    window.scrollTo({ top: 0 });

    app.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', () =>
      BOB.track('affiliate_click', { item_id: a.dataset.go, category: cat.id })));
    app.querySelectorAll('[data-tip]').forEach((a) => a.addEventListener('click', () => BOB.track('tip_click', { category: cat.id })));
    app.querySelectorAll('[data-video]').forEach((a) => a.addEventListener('click', () =>
      BOB.track('video_click', { item_id: a.dataset.video, category: cat.id })));

    const shareUrl = location.href;
    const asText = () => [
      `My BuyOrBye ${cat.short} stack (${range(stack.total.min, stack.total.max)})`, '',
      ...stack.items.map(({ item, label: l }, i) =>
        `${i + 1}. ${l}: ${item.name} (${isFree(item) ? (absLinks[i] ? 'free' : '€0') : priceRange(item) + (item.price_note ? ' ' + item.price_note : '')})${absLinks[i] ? '\n   ' + absLinks[i] : ''}`),
      '', `Full breakdown: ${shareUrl}`,
    ].join('\n');

    app.querySelector('.actions').addEventListener('click', async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (!act) return;
      if (act === 'copy') {
        try { await navigator.clipboard.writeText(asText()); BOB.toast('Stack copied'); } catch { prompt('Copy your stack:', asText()); }
      } else if (act === 'print') {
        window.print();
      } else if (act === 'email') {
        location.href = `mailto:?subject=${encodeURIComponent('My BuyOrBye stack')}&body=${encodeURIComponent(asText())}`;
      } else if (act === 'share') {
        if (navigator.share) { try { await navigator.share({ title: 'My BuyOrBye stack', url: shareUrl }); } catch { /* cancelled */ } }
        else { try { await navigator.clipboard.writeText(shareUrl); BOB.toast('Link copied'); } catch { prompt('Copy this link:', shareUrl); } }
      }
    });
  }
})();

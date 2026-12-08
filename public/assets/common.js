/* BuyOrBye shared code: settings, catalog, header/footer, cookie consent, analytics. */
(function () {
  const BOB = (window.BOB = {});
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage blocked */ } },
  };
  BOB.store = store;

  // ---------- theme ----------
  const savedTheme = store.get('bob-theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

  // ---------- helpers ----------
  BOB.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  BOB.euro = (n) => '€' + Number(n).toLocaleString('en-IE', { maximumFractionDigits: 0 });
  BOB.range = (min, max) => {
    min = Number(min) || 0; max = Number(max) || 0;
    if (!min && !max) return '€0';
    return min === max ? BOB.euro(min) : `${BOB.euro(min)}–${BOB.euro(max)}`;
  };
  BOB.list = (s) => String(s || '').split('|').map((x) => x.trim()).filter(Boolean);

  BOB.parseCSV = function (text) {
    const rows = []; let row = [], field = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some((v) => v !== '')) rows.push(row);
        row = [];
      } else field += ch;
    }
    row.push(field); if (row.some((v) => v !== '')) rows.push(row);
    if (!rows.length) return [];
    const head = rows[0].map((h) => h.trim().toLowerCase());
    return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
  };

  // Same rules as lib/catalog.mjs (used only when previewing without the server functions).
  BOB.resolveLink = function (link, s, ref) {
    if (!link) return '';
    const tag = s.amazonTag ? `tag=${encodeURIComponent(s.amazonTag)}` : '';
    const domain = s.amazonDomain || 'www.amazon.co.uk';
    if (link.startsWith('amzn:')) return `https://${domain}/s?k=${encodeURIComponent(link.slice(5).trim())}${tag ? '&' + tag : ''}`;
    if (link.startsWith('asin:')) return `https://${domain}/dp/${encodeURIComponent(link.slice(5).trim())}${tag ? '?' + tag : ''}`;
    if (link.startsWith('awin:')) {
      const rest = link.slice(5); const i = rest.indexOf(':');
      const mid = rest.slice(0, i).trim(); const url = rest.slice(i + 1).trim();
      if (!/^https?:\/\//i.test(url)) return '';
      if (!s.awinPublisherId || !(s.awinMerchants || []).map(String).includes(mid)) return url;
      return `https://www.awin1.com/cread.php?awinmid=${encodeURIComponent(mid)}&awinaffid=${encodeURIComponent(s.awinPublisherId)}${ref ? '&clickref=' + encodeURIComponent(ref) : ''}&ued=${encodeURIComponent(url)}`;
    }
    return /^https?:\/\//i.test(link) ? link : '';
  };

  // ---------- data loading ----------
  async function getJSON(url) { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(url); return r.json(); }
  BOB.settings = getJSON('/data/settings.json').catch(() => ({}));
  BOB.quiz = () => getJSON('/data/quiz.json');

  // Live catalog via /api/catalog (Netlify Function). Falls back to the static CSV for local previews,
  // in which case product buttons link straight to the retailer instead of through /go/.
  BOB.catalog = (async () => {
    try {
      const r = await fetch('/api/catalog');
      const t = r.ok ? await r.text() : '';
      if (t.trim().toLowerCase().startsWith('id,')) return { rows: BOB.parseCSV(t), redirects: true };
    } catch { /* functions not available */ }
    const r = await fetch('/data/catalog.csv', { cache: 'no-cache' });
    return { rows: BOB.parseCSV(await r.text()), redirects: false };
  })().then((c) => {
    c.rows = c.rows.filter((x) => x.id && String(x.active).toUpperCase() !== 'FALSE');
    return c;
  });

  // Outbound link for a product. `absolute` is for copied text, emails and PDFs.
  BOB.linkFor = async function (item, absolute) {
    const [cat, s] = await Promise.all([BOB.catalog, BOB.settings]);
    if (!BOB.resolveLink(item.link, s, item.id)) return '';
    if (cat.redirects) return (absolute ? location.origin : '') + '/go/' + encodeURIComponent(item.id);
    return BOB.resolveLink(item.link, s, item.id);
  };

  // ---------- analytics (only after consent) ----------
  BOB.track = function (name, params) {
    try {
      if (window.gtag) window.gtag('event', name, params || {});
      if (window.fbq && name === 'quiz_complete') window.fbq('track', 'Lead');
    } catch { /* ignore */ }
  };

  function loadAnalytics(s) {
    if (s.ga4Id && !window.gtag) {
      const sc = document.createElement('script');
      sc.async = true; sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(s.ga4Id);
      document.head.appendChild(sc);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', s.ga4Id, { anonymize_ip: true });
    }
    if (s.metaPixelId && !window.fbq) {
      /* Standard Meta Pixel bootstrap */
      !function (f, b, e, v, n, t, sc) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; sc = b.getElementsByTagName(e)[0]; sc.parentNode.insertBefore(t, sc); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', s.metaPixelId); window.fbq('track', 'PageView');
    }
  }

  function consentBanner(s) {
    if (!s.ga4Id && !s.metaPixelId) return; // nothing to consent to
    const choice = store.get('bob-consent');
    if (choice === 'yes') return loadAnalytics(s);
    if (choice === 'no') return;
    const el = document.createElement('div');
    el.className = 'consent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Cookie choice');
    el.innerHTML = `<p>We'd like to use analytics cookies to see which stacks people find useful. No ads follow you around because of this site. <a href="/privacy#cookies">Details</a></p>
      <div class="consent-actions"><button class="btn btn-ghost" data-c="no">No thanks</button><button class="btn" data-c="yes">Accept</button></div>`;
    el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-c]'); if (!c) return;
      store.set('bob-consent', c.dataset.c);
      if (c.dataset.c === 'yes') loadAnalytics(s);
      el.remove();
    });
    document.body.appendChild(el);
  }

  // ---------- layout ----------
  const page = document.body.dataset.page || '';
  function header(s) {
    const tip = s.stripeTipLink ? `<a class="nav-tip" href="${BOB.esc(s.stripeTipLink)}" target="_blank" rel="noopener">Buy me a coffee</a>` : '';
    return `<a class="skip" href="#main">Skip to content</a>
    <header class="site-header"><div class="wrap header-row">
      <a class="logo" href="/" aria-label="BuyOrBye home">Buy<span class="logo-or">or</span><span class="logo-bye">Bye</span></a>
      <nav class="nav" aria-label="Main">
        <a href="/#categories" ${page === 'home' ? 'aria-current="page"' : ''}>Stack Finder</a>
        <a href="/promote" ${page === 'promote' ? 'aria-current="page"' : ''}>Promote</a>
        ${tip}
        <button class="theme-toggle" type="button" aria-label="Switch light or dark mode">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/></svg>
        </button>
      </nav>
    </div></header>`;
  }
  function footer(s) {
    const socials = [['tiktokUrl', 'TikTok'], ['instagramUrl', 'Instagram'], ['youtubeUrl', 'YouTube']]
      .filter(([k]) => s[k]).map(([k, n]) => `<a href="${BOB.esc(s[k])}" target="_blank" rel="noopener me">${n}</a>`).join('');
    return `<footer class="site-footer"><div class="wrap">
      <div class="footer-grid">
        <div>
          <a class="logo" href="/">Buy<span class="logo-or">or</span><span class="logo-bye">Bye</span></a>
          <p class="muted small">Buy the right gear. Bye the waste.</p>
          ${socials ? `<p class="footer-social small">${socials}</p>` : ''}
        </div>
        <nav class="footer-links" aria-label="Footer">
          <a href="/#categories">Stack Finder</a><a href="/promote">Promote your product</a>
          <a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/contact">Contact</a>
          <button type="button" class="linklike" data-cookie-settings>Cookie settings</button>
          ${s.stripeTipLink ? `<a href="${BOB.esc(s.stripeTipLink)}" target="_blank" rel="noopener">☕ Buy me a coffee</a>` : ''}
        </nav>
      </div>
      <p class="small muted disclosure-foot">Some links on this site are affiliate links. If you buy through them we may earn a small commission, at no extra cost to you. It never changes which products we recommend. As an Amazon Associate we earn from qualifying purchases. Prices are typical ranges in euro and change often, so always check the retailer. Partner listings are paid and always labelled.</p>
      <p class="small muted">© ${new Date().getFullYear()} BuyOrBye</p>
    </div></footer>`;
  }

  BOB.settings.then((s) => {
    document.body.insertAdjacentHTML('afterbegin', header(s));
    document.body.insertAdjacentHTML('beforeend', footer(s));
    document.querySelectorAll('[data-setting]').forEach((el) => {
      const v = s[el.dataset.setting]; if (v) el.textContent = v;
    });
    document.querySelectorAll('[data-setting-mail]').forEach((el) => {
      if (s.contactEmail) { el.textContent = s.contactEmail; el.href = 'mailto:' + s.contactEmail; }
    });
    document.querySelector('.theme-toggle').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme') ||
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      store.set('bob-theme', next);
    });
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-cookie-settings]')) {
        store.del('bob-consent');
        if (!s.ga4Id && !s.metaPixelId) { BOB.toast('This site is not using any analytics cookies right now.'); return; }
        location.reload();
      }
    });
    consentBanner(s);
  });

  BOB.toast = function (msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  };

  // ---------- icons ----------
  BOB.icon = function (name) {
    const p = {
      cube: '<path d="M12 2 3 7v10l9 5 9-5V7l-9-5zm0 2.3 6.6 3.7L12 11.7 5.4 8 12 4.3zM5 9.7l6 3.4v6.6l-6-3.3V9.7zm8 10V13.1l6-3.4v6.7l-6 3.3z"/>',
      desk: '<path d="M2 6h20v2h-1v12h-2v-5H5v5H3V8H2V6zm3 2v5h6V8H5zm8 0v5h6V8h-6zm1 2h4v1.5h-4V10z"/>',
      mic: '<path d="M12 2a4 4 0 0 0-4 4v6a4 4 0 0 0 8 0V6a4 4 0 0 0-4-4zm-7 9h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V21h3v2H8v-2h3v-3.1A7 7 0 0 1 5 11z"/>',
      tent: '<path fill-rule="evenodd" d="M12 2.5 1 21h22L12 2.5zm0 4.1L19.5 19H15l-3-5.5L9 19H4.5L12 6.6z"/>',
      leaf: '<path d="M21 2v2c0 10-3.4 17-11 17-1.5 0-2.9-.4-4.1-1.1l-2.5 2.5L2 20.9l2.4-2.4A8 8 0 0 1 3 14C3 6.6 10 2 19 2h2zm-2 2.1C11.3 4.5 5 8.2 5 14c0 .8.1 1.5.4 2.2l6.9-6.9 1.4 1.4-6.9 6.9c.9.5 2 .8 3.2.8 5.6 0 8.6-5.3 9-14.3z"/>',
      cup: '<path d="M3 8h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V8zm14 1h1.5a3.5 3.5 0 0 1 0 7H17v-2h1.5a1.5 1.5 0 0 0 0-3H17V9zM2 21h17v2H2v-2zM7 2h2v4H7V2zm4 0h2v4h-2V2z"/>',
    }[name] || '';
    return `<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">${p}</svg>`;
  };
})();

#!/usr/bin/env node
/* Stamps the shared head tags, header and footer into every page in public/.
   No dependencies. Netlify runs it on every deploy (see netlify.toml), and it is
   safe to run locally: `node tools/build-pages.mjs`. Output is idempotent.

   Each page marks the regions with:
     <!-- @head --><!-- /@head -->      shared <head> tags (fonts, icon, CSS)
     <!-- @header --><!-- /@header -->  site header + navigation
     <!-- @footer --><!-- /@footer -->  site footer
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const settings = JSON.parse(fs.readFileSync(path.join(pub, 'data/settings.json'), 'utf8'));
const quiz = JSON.parse(fs.readFileSync(path.join(pub, 'data/quiz.json'), 'utf8'));

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const head = `
  <meta name="theme-color" content="#17150f">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,700;12..96,800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/style.css">
  <script>try{var t=localStorage.getItem('bob-theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
  `;

function header(page) {
  const cur = (p) => (p === page ? ' aria-current="page"' : '');
  return `
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="wrap header-row">
  <a class="logo" href="/" aria-label="BuyOrBye home">Buy<span class="logo-or">or</span><span class="logo-bye">Bye</span></a>
  <nav class="nav" aria-label="Main">
    <a class="nav-link" href="/#setups">Popular setups</a>
    <a class="nav-link" href="/methodology"${cur('methodology')}>How we pick</a>
    <a class="nav-link nav-hide-sm" href="/about"${cur('about')}>About</a>
    <a class="btn btn-sm" href="/#start">Build my setup</a>
    <button class="theme-toggle" type="button" aria-label="Switch between light and dark mode">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/></svg>
    </button>
  </nav>
</div></header>
`;
}

function footer() {
  const socials = [['tiktokUrl', 'TikTok'], ['instagramUrl', 'Instagram'], ['youtubeUrl', 'YouTube'], ['pinterestUrl', 'Pinterest'], ['facebookUrl', 'Facebook']]
    .filter(([k]) => settings[k]).map(([k, n]) => `<a href="${esc(settings[k])}" target="_blank" rel="noopener me">${n}</a>`);
  const cats = quiz.categories.map((c) => `<a href="/quiz?c=${esc(c.id)}">${esc(c.short)}</a>`).join('');
  const tip = settings.stripeTipLink ? `<a href="${esc(settings.stripeTipLink)}" target="_blank" rel="noopener" data-tip>Buy me a coffee</a>` : '';
  return `
<footer class="site-footer"><div class="wrap">
  <div class="footer-grid">
    <div class="footer-brand">
      <a class="logo" href="/">Buy<span class="logo-or">or</span><span class="logo-bye">Bye</span></a>
      <p class="muted small">Buy the right gear. Bye the waste.<br>Spend smarter, not more.</p>
      ${socials.length ? `<p class="footer-social small">${socials.join('')}</p>` : ''}
    </div>
    <nav class="footer-col" aria-label="Categories"><h2 class="footer-h">Categories</h2>${cats}</nav>
    <nav class="footer-col" aria-label="BuyOrBye"><h2 class="footer-h">BuyOrBye</h2>
      <a href="/about">About</a><a href="/methodology">How we pick products</a><a href="/best-beginner-3d-printer-ireland">Beginner 3D printer guide</a><a href="/gifts-under-50">Gifts under €50</a><a href="/promote">Promote your product</a><a href="/contact">Contact</a>${tip}
    </nav>
    <nav class="footer-col" aria-label="Legal"><h2 class="footer-h">Legal</h2>
      <a href="/terms#affiliate">Affiliate disclosure</a><a href="/privacy">Privacy policy</a><a href="/privacy#cookies">Cookies</a><a href="/terms">Terms</a>
      <button type="button" class="linklike" data-cookie-settings>Cookie settings</button>
    </nav>
  </div>
  <p class="small muted disclosure-foot">Some links on this site are affiliate links. If you buy through them we may earn a small commission, at no extra cost to you. Commission never decides what we recommend, and some picks earn us nothing. As an Amazon Associate we earn from qualifying purchases. Prices shown are typical prices in euro, not live retailer prices: always check the retailer. Partner listings are paid and always labelled "Sponsored".</p>
  <p class="small muted">© ${new Date().getFullYear()} BuyOrBye · Made by RJK Studios</p>
</div></footer>
`;
}

function stamp(html, name, content) {
  const re = new RegExp(`(<!-- @${name} -->)[\\s\\S]*?(<!-- /@${name} -->)`);
  if (!re.test(html)) throw new Error(`missing @${name} marker`);
  return html.replace(re, `$1${content}$2`);
}

let n = 0;
for (const f of fs.readdirSync(pub).filter((x) => x.endsWith('.html'))) {
  const file = path.join(pub, f);
  let html = fs.readFileSync(file, 'utf8');
  const page = (html.match(/<body[^>]*data-page="([^"]+)"/) || [])[1] || '';
  html = stamp(html, 'head', head);
  html = stamp(html, 'header', header(page));
  html = stamp(html, 'footer', footer());
  fs.writeFileSync(file, html);
  n++;
}
console.log(`build-pages: stamped ${n} pages`);

// Shared helpers for the Netlify Functions.
// The catalog comes from a published Google Sheet (CATALOG_CSV_URL) when set,
// otherwise from public/data/catalog.csv on the site itself.

export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(v => v !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some(v => v !== '')) rows.push(row);
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim().toLowerCase());
  return rows.slice(1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

// Turns the short link formats used in the sheet into real outbound URLs.
//   amzn:search words          -> Amazon search with your tag
//   asin:B0XXXXXXX             -> Amazon product page with your tag
//   awin:<merchantId>:<url>    -> Awin tracking link (only if you're approved with that merchant)
//   https://...                -> used as-is (PartnerStack, brand programmes, any full affiliate link)
export function resolveLink(link, s, clickRef = '') {
  if (!link) return '';
  const tag = s.amazonTag ? `tag=${encodeURIComponent(s.amazonTag)}` : '';
  const domain = s.amazonDomain || 'www.amazon.co.uk';
  if (link.startsWith('amzn:')) {
    return `https://${domain}/s?k=${encodeURIComponent(link.slice(5).trim())}${tag ? '&' + tag : ''}`;
  }
  if (link.startsWith('asin:')) {
    return `https://${domain}/dp/${encodeURIComponent(link.slice(5).trim())}${tag ? '?' + tag : ''}`;
  }
  if (link.startsWith('awin:')) {
    const rest = link.slice(5);
    const i = rest.indexOf(':');
    const mid = rest.slice(0, i).trim();
    const url = rest.slice(i + 1).trim();
    if (!/^https?:\/\//i.test(url)) return '';
    const approved = (s.awinMerchants || []).map(String).includes(mid);
    if (!s.awinPublisherId || !approved) return url;
    return `https://www.awin1.com/cread.php?awinmid=${encodeURIComponent(mid)}&awinaffid=${encodeURIComponent(s.awinPublisherId)}` +
      (clickRef ? `&clickref=${encodeURIComponent(clickRef)}` : '') + `&ued=${encodeURIComponent(url)}`;
  }
  return /^https?:\/\//i.test(link) ? link : '';
}

async function siteText(req, path) {
  try {
    const res = await fetch(new URL(path, req.url));
    return res.ok ? await res.text() : '';
  } catch {
    return '';
  }
}

export async function loadSettings(req) {
  let s = {};
  try { s = JSON.parse(await siteText(req, '/data/settings.json')); } catch { /* use defaults */ }
  const env = (k) => (globalThis.Netlify ? Netlify.env.get(k) : process.env[k]) || '';
  if (env('AMAZON_TAG')) s.amazonTag = env('AMAZON_TAG');
  if (env('AWIN_PUBLISHER_ID')) s.awinPublisherId = env('AWIN_PUBLISHER_ID');
  return s;
}

export async function loadCatalogText(req) {
  const sheet = (globalThis.Netlify ? Netlify.env.get('CATALOG_CSV_URL') : process.env.CATALOG_CSV_URL) || '';
  if (sheet) {
    try {
      const res = await fetch(sheet);
      if (res.ok) {
        const text = await res.text();
        if (text.trim().toLowerCase().startsWith('id,')) return { text, source: 'sheet' };
      }
    } catch { /* fall back to the site copy */ }
  }
  return { text: await siteText(req, '/data/catalog.csv'), source: 'site' };
}

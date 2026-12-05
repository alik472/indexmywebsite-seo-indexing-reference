#!/usr/bin/env node
// Zero-dependency Node 20+ CLI to fetch an XML sitemap and submit URLs to IndexNow (Bing, Yandex, Seznam, Naver)
// For automated Google + Bing/IndexNow queuing, retries, GSC URL Inspection tracking & MCP: https://indexmywebsite.com

const [,, sitemapUrl, key, keyLocation] = process.argv;
if (!sitemapUrl || !key) {
  console.error('Usage: node scripts/indexnow-sitemap-ping.mjs <sitemap-url> <indexnow-key> [key-location-url]');
  process.exit(1);
}

const parsed = new URL(sitemapUrl);
const xml = await (await fetch(sitemapUrl)).text();
const urls = [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()))]
  .filter((u) => { try { return new URL(u).host === parsed.host; } catch { return false; } });

if (!urls.length) {
  console.error('No same-host <loc> URLs found in sitemap.');
  process.exit(1);
}

const payload = {
  host: parsed.host,
  key,
  keyLocation: keyLocation || `${parsed.origin}/${key}.txt`,
  urlList: urls.slice(0, 10000),
};

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});
console.log(`IndexNow HTTP ${res.status} — submitted ${payload.urlList.length} URLs for ${parsed.host}`);

/* Typed chat questions must get real answers with the listed prices, on a
 * host that serves only the static build — which is what forgemodedevelopment.com
 * is: the repo has no api/ or functions/ directory, so every /api/* route
 * (including /api/assistant/chat) is answered with the host's own 404.
 *
 * This test reproduces that host exactly: it serves dist/, rewrites unknown
 * paths to index.html, and returns 404 for /api/*. Then it types a question
 * like a visitor would and checks the reply carries the price from
 * src/config/pricing.json.
 *
 * Before: "How much is a 3 page website?" → the generic cost sentence with no
 * $249; "Do you build online stores?" → "The assistant is unavailable right
 * now." After: both answered.
 *
 * npm run test:assistant
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import fss from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { brotliDecompressSync } from 'node:zlib';
import { chromium as browserType } from 'playwright-core';
import chromium from '@sparticuz/chromium';

const root = process.cwd();
const dist = path.join(root, 'dist');
const artifacts = path.join(root, '.customer-pilot/assistant');
const pricing = JSON.parse(fss.readFileSync(path.join(root, 'src/config/pricing.json'), 'utf8'));
const price3 = pricing.pagePricing['3'];
const money3 = `$${Number(price3).toLocaleString('en-US')}`;

if (!fss.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html is missing — run npm run build first');
  process.exit(1);
}
await fs.mkdir(artifacts, { recursive: true });

/* ── a static-only host: SPA fallback for pages, 404 for /api/* ───────── */
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname.startsWith('/api/')) {
    // exactly what the static host answers today
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><title>404</title>Not Found');
    return;
  }
  const file = path.join(dist, decodeURIComponent(url.pathname));
  const served = fss.existsSync(file) && fss.statSync(file).isFile() ? file : path.join(dist, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(served)] || 'application/octet-stream' });
  res.end(fss.readFileSync(served));
});
await new Promise((resolve) => server.listen(5210, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:5210';

let browser;
const scratch = await fs.mkdtemp(path.join(process.env.TMPDIR || '/tmp', 'forge-assistant-'));
try {
  const archive = path.join(scratch, 'libs.tar');
  await fs.writeFile(archive, brotliDecompressSync(await fs.readFile(path.join(root, 'node_modules/@sparticuz/chromium/bin/al2023.tar.br'))));
  execFileSync('tar', ['-xf', archive, '-C', scratch]);
  browser = await browserType.launch({
    executablePath: await chromium.executablePath(),
    headless: true,
    args: chromium.args.filter((a) => !['--disable-web-security', '--allow-running-insecure-content', '--single-process'].includes(a)),
    env: { ...process.env, LD_LIBRARY_PATH: `${path.join(scratch, 'lib')}:${process.env.LD_LIBRARY_PATH || ''}` },
  });

  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await context.route('**fonts.googleapis.com**', (r) => r.abort());
    await context.route('**fonts.gstatic.com**', (r) => r.abort());
    const apiCalls = [];
    page.on('response', (r) => { if (new URL(r.url()).pathname.startsWith('/api/')) apiCalls.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    await page.goto(base + '/', { waitUntil: 'load' });

    const panel = page.locator('[aria-label="Forge Mode website assistant"]');
    await panel.waitFor();
    // the AI disclosure stays visible in the chat
    assert.ok(await panel.getByText(/automated AI assistant for Forge Mode, not a person/i).count(), 'AI disclosure line is missing');

    const input = panel.getByLabel('Message the assistant');
    async function ask(question) {
      await input.fill(question);
      await input.press('Enter');
      await page.waitForTimeout(50);
      // the reply is the last assistant bubble; wait for it to stop being the placeholder
      await page.waitForFunction((q) => {
        const bubbles = [...document.querySelectorAll('[aria-label="Forge Mode website assistant"] .whitespace-pre-wrap')];
        const texts = bubbles.map((b) => b.textContent || '');
        const asked = texts.some((t) => t.trim() === q);
        const last = texts[texts.length - 1] || '';
        return asked && last.trim() !== q && !/Thinking/i.test(last);
      }, question, { timeout: 15000 });
      return page.evaluate(() => {
        const bubbles = [...document.querySelectorAll('[aria-label="Forge Mode website assistant"] .whitespace-pre-wrap')];
        return (bubbles[bubbles.length - 1]?.textContent || '').trim();
      });
    }

    const priceAnswer = await ask('How much is a 3 page website?');
    assert.match(priceAnswer, new RegExp(`\\${money3}\\b`), `3-page answer must quote the listed price ${money3}, got: ${priceAnswer}`);
    assert.match(priceAnswer, /3-page site/i, `3-page answer must say which page count it priced, got: ${priceAnswer}`);
    assert.doesNotMatch(priceAnswer, /unavailable/i, `3-page answer fell through to the unavailable message: ${priceAnswer}`);

    const storeAnswer = await ask('Do you build online stores?');
    assert.doesNotMatch(storeAnswer, /assistant is unavailable/i, `store question was not answered: ${storeAnswer}`);
    assert.match(storeAnswer, /store|checkout/i, `store question needs a real answer, got: ${storeAnswer}`);

    const timelineAnswer = await ask('How long does it take?');
    assert.match(timelineAnswer, /can't give a delivery date|owner sets expected timing/i, `timeline answer: ${timelineAnswer}`);

    const hostAnswer = await ask('Do you handle hosting and the domain?');
    assert.match(hostAnswer, /separate/i, `hosting answer: ${hostAnswer}`);

    // every one of these was a 404 from the static host — the chat answered anyway
    assert.ok(apiCalls.some((c) => c.startsWith('404 /api/assistant/chat')), `the static host did not return 404 for /api/assistant/chat (saw ${JSON.stringify(apiCalls)})`);

    await page.screenshot({ path: path.join(artifacts, `typed-questions-${width}.png`), fullPage: false });
    console.log(`PASS ${width}px: "3 page website" → ${money3}; stores, timing and hosting answered; /api/assistant/chat returned 404 and the chat still replied`);
    await context.close();
  }
} finally {
  await browser?.close();
  server.close();
  await fs.rm(scratch, { recursive: true, force: true }).catch(() => {});
}
console.log(`PASS assistant fallback: typed questions answered from pricing.json (3 pages ${money3}) with no API`);

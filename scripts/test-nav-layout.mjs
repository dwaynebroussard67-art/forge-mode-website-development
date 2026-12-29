/* Desktop navigation + hero backdrop regression.
 *
 * What the owner saw before this fix (1440px):
 *   • "FORGEMODE" and "Home" ran into each other
 *   • "Fast start" and "Email us" wrapped to two lines
 *   • the orange "Start a build" button wrapped over three lines
 *   • the AI-build animation sat behind the chat panel — one sliver visible
 *
 * The bar now holds six links plus a "More" menu, every label is
 * nowrap, the CTA cannot be squeezed, and below 1280px the hamburger takes
 * over instead of cramming eleven links in. The animation moved out of the
 * background into its own space under the headline, where nothing covers it.
 *
 * npm run test:nav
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
const artifacts = path.join(root, '.customer-pilot/nav');
if (!fss.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/index.html is missing — run npm run build first');
  process.exit(1);
}
await fs.mkdir(artifacts, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const file = path.join(dist, decodeURIComponent(url.pathname));
  const served = fss.existsSync(file) && fss.statSync(file).isFile() ? file : path.join(dist, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(served)] || 'application/octet-stream' });
  res.end(fss.readFileSync(served));
});
await new Promise((resolve) => server.listen(5211, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:5211';

let browser;
const scratch = await fs.mkdtemp(path.join(process.env.TMPDIR || '/tmp', 'forge-nav-'));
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

  for (const [width, height] of [[1024, 768], [1280, 800], [1440, 900], [1920, 1080]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await context.route('**fonts.googleapis.com**', (r) => r.abort());
    await context.route('**fonts.gstatic.com**', (r) => r.abort());
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.locator('header').waitFor();
    await page.waitForTimeout(300);

    const layout = await page.evaluate(() => {
      const rect = (el) => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height) }; };
      const bar = document.querySelector('header > div');
      const nav = document.querySelector('header nav[aria-label="Main"]');
      const logo = document.querySelector('header a[href="/"]');
      const cta = [...document.querySelectorAll('header a')].find((a) => /Start a build/.test(a.textContent || '')) || null;
      const links = nav ? [...nav.querySelectorAll('a, button')].filter((el) => el.getBoundingClientRect().width > 0) : [];
      const actions = [...document.querySelectorAll('header div.hidden > a, header div.hidden > span a')];
      const backdrop = document.querySelector('[data-testid="ai-build-backdrop"]');
      const chat = document.querySelector('[aria-label="Forge Mode website assistant"]');
      return {
        bar: { ...rect(bar), scrollWidth: bar.scrollWidth, clientWidth: bar.clientWidth },
        navVisible: !!nav && nav.getBoundingClientRect().width > 0,
        logo: logo ? rect(logo) : null,
        cta: cta ? { ...rect(cta), text: (cta.textContent || '').trim() } : null,
        links: links.map((el) => ({ text: (el.textContent || '').trim(), ...rect(el) })),
        actions: actions.filter((el) => el.getBoundingClientRect().width > 0).map((el) => ({ text: (el.textContent || '').trim(), ...rect(el) })),
        backdrop: backdrop ? rect(backdrop) : null,
        chat: chat ? rect(chat) : null,
        viewport: { width: innerWidth, height: innerHeight },
        hamburger: (() => { const b = [...document.querySelectorAll('header button')].find((x) => x.getAttribute('aria-label') === 'Menu'); return b && b.getBoundingClientRect().width > 0 ? rect(b) : null; })(),
      };
    });

    const fail = (message) => { throw new Error(`${width}px: ${message}\n${JSON.stringify(layout, null, 1)}`); };

    // 1. the header row itself never overflows or grows taller than one line of actions
    assert.ok(layout.bar.scrollWidth <= layout.bar.clientWidth + 1, `${width}px: header row overflows (${layout.bar.scrollWidth} > ${layout.bar.clientWidth})`);
    assert.ok(layout.bar.height <= 88, `${width}px: header is ${layout.bar.height}px tall — items are wrapping`);
    assert.ok(layout.logo && layout.logo.right <= layout.viewport.width, `${width}px: logo runs past the viewport`);

    if (width >= 1280) {
      // 2. desktop bar: single-line labels, real gaps, a CTA that keeps its shape
      assert.ok(layout.navVisible, `${width}px: the desktop nav should be visible at 1280px and wider`);
      assert.ok(!layout.hamburger, `${width}px: the hamburger should be hidden once the desktop bar shows`);
      for (const link of layout.links) {
        assert.ok(link.height <= 26, `${width}px: nav item "${link.text}" is ${link.height}px tall — it wrapped`);
        assert.ok(link.right <= layout.viewport.width, `${width}px: nav item "${link.text}" runs past the viewport`);
      }
      assert.ok(layout.links.length >= 7, `${width}px: expected the bar links plus "More", found ${layout.links.length}`);
      assert.ok(layout.links[0].left - layout.logo.right >= 16, `${width}px: logo and "${layout.links[0].text}" are ${layout.links[0].left - layout.logo.right}px apart — they collide`);
      for (let i = 1; i < layout.links.length; i++) {
        assert.ok(layout.links[i].left - layout.links[i - 1].right >= 6, `${width}px: "${layout.links[i - 1].text}" and "${layout.links[i].text}" are touching`);
      }
      assert.ok(layout.cta, `${width}px: no "Start a build" button in the bar`);
      assert.ok(layout.cta.height <= 52, `${width}px: the "Start a build" button is ${layout.cta.height}px tall — its label wrapped`);
      assert.ok(layout.cta.width >= 120, `${width}px: the "Start a build" button was squeezed to ${layout.cta.width}px`);
      assert.match(layout.cta.text, /^Start a build$/, `${width}px: button label is "${layout.cta.text}"`);
    } else {
      // 3. below 1280 the bar collapses instead of cramming
      assert.ok(!layout.navVisible, `${width}px: the desktop nav must be hidden below 1280px`);
      assert.ok(layout.hamburger && layout.hamburger.width > 0, `${width}px: the hamburger is missing`);
      assert.ok(layout.hamburger.right <= layout.viewport.width, `${width}px: the hamburger runs past the viewport`);
    }

    // 4. the animation is in its own space: never under the chat panel
    assert.ok(layout.backdrop, `${width}px: the AI-build animation is not on the page`);
    assert.ok(layout.backdrop.width >= 300 && layout.backdrop.height >= 250, `${width}px: the animation collapsed to ${layout.backdrop.width}x${layout.backdrop.height}`);
    assert.ok(layout.chat, `${width}px: the hero chat panel is missing`);
    const overlapX = Math.min(layout.backdrop.right, layout.chat.right) - Math.max(layout.backdrop.left, layout.chat.left);
    const overlapY = Math.min(layout.backdrop.bottom, layout.chat.bottom) - Math.max(layout.backdrop.top, layout.chat.top);
    assert.ok(overlapX <= 0 || overlapY <= 0, `${width}px: the chat panel still covers the animation (${overlapX}x${overlapY}px overlap)`);
    /* At 1280px and wider the animation must be on the first screen. At
     * 1024x768 the hero text stack alone is taller than the viewport, so the
     * animation sits just under it — one short scroll away, never behind the
     * chat panel. */
    const fold = width >= 1280 ? layout.viewport.height : layout.viewport.height + 320;
    assert.ok(layout.backdrop.top < fold, `${width}px: the animation starts at ${layout.backdrop.top}px — too far down the page (limit ${fold}px)`);

    await page.screenshot({ path: path.join(artifacts, `home-${width}.png`) });
    console.log(`PASS ${width}px: bar ${layout.bar.height}px tall, ${layout.links.length} bar items on one line, CTA ${layout.cta ? `${layout.cta.width}x${layout.cta.height}` : 'hidden'}, animation at y=${layout.backdrop.top} clear of the chat`);
    await context.close();
  }
} finally {
  await browser?.close();
  server.close();
  await fs.rm(scratch, { recursive: true, force: true }).catch(() => {});
}
console.log('PASS nav + hero backdrop layout');

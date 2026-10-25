/* Synthetic browser + real API regression. No production data, mail or charges.
 * npm run build && node scripts/test-hiring-journey.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { brotliDecompressSync } from 'node:zlib';
import { chromium as browserType } from 'playwright-core';
import chromium from '@sparticuz/chromium';

const root = process.cwd();
const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'forge-hiring-'));
const artifacts = path.join(root, '.customer-pilot/hiring');
await fs.mkdir(artifacts, { recursive: true });
const children = [];
let browser;
let activeContext;
let activePage;
let logs = '';
function start(args, cwd, env) {
  const child = spawn(process.execPath, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', b => { logs += b; });
  children.push(child);
  return child;
}
async function ready(child, marker) {
  if (logs.includes(marker)) return;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { clean(); reject(new Error(`Startup timed out: ${logs}`)); }, 20000);
    const read = () => { if (logs.includes(marker)) { clean(); resolve(); } };
    const exit = code => { clean(); reject(new Error(`Server exited ${code}: ${logs}`)); };
    function clean() { clearTimeout(timer); child.stdout.off('data', read); child.stderr.off('data', read); child.off('exit', exit); }
    child.stdout.on('data', read); child.stderr.on('data', read); child.once('exit', exit);
  });
}
try {
  // Copy code only: .env and all real data stay outside the disposable server.
  await fs.cp(path.join(root, 'server'), path.join(scratch, 'server'), {
    recursive: true, filter: source => !['.env', 'data'].includes(path.basename(source)),
  });
  await fs.cp(path.join(root, 'src/config'), path.join(scratch, 'src/config'), { recursive: true });
  await fs.mkdir(path.join(scratch, 'data'));
  const password = crypto.randomBytes(24).toString('hex');
  const salt = crypto.randomBytes(16).toString('hex');
  await fs.writeFile(path.join(scratch, 'data/staff.json'), JSON.stringify({ accounts: [{
    user: 'owner', name: 'Synthetic Owner', role: 'owner', salt,
    hash: crypto.pbkdf2Sync(password, salt, 50000, 64, 'sha512').toString('hex'), tokenVersion: 0,
  }] }));
  const env = { PATH: process.env.PATH, HOME: scratch, NODE_ENV: 'test', PORT: '8799',
    FM_DATA_DIR: path.join(scratch, 'data'), FM_SKIP_DEMO_SEEDS: 'true',
    FM_SERVER_SECRET: crypto.randomBytes(32).toString('hex'), FM_PIPELINE_AUTO_BUILD: 'false',
    FM_PIPELINE_TIME: '23:59', NO_COLOR: '1' };
  const api = start(['server/index.mjs'], scratch, env);
  await ready(api, 'forge api on :8799');
  const preview = start(['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '5201', '--strictPort'], root,
    { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' });
  await ready(preview, ':5201/');
  const archive = path.join(scratch, 'libs.tar');
  await fs.writeFile(archive, brotliDecompressSync(await fs.readFile(path.join(root, 'node_modules/@sparticuz/chromium/bin/al2023.tar.br'))));
  execFileSync('tar', ['-xf', archive, '-C', scratch]);
  browser = await browserType.launch({ executablePath: await chromium.executablePath(), headless: true,
    args: chromium.args.filter(a => !['--disable-web-security', '--allow-running-insecure-content', '--single-process'].includes(a)),
    env: { ...process.env, LD_LIBRARY_PATH: `${path.join(scratch, 'lib')}:${process.env.LD_LIBRARY_PATH || ''}` } });
  const apiBase = 'http://127.0.0.1:8799';
  const base = 'http://127.0.0.1:5201';
  const login = await fetch(apiBase + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ user: 'owner', pass: password }) });
  const session = await login.json();
  assert.ok(session.token, 'Synthetic owner login failed');
  for (const width of (process.env.FORGE_HIRING_WIDTH ? [Number(process.env.FORGE_HIRING_WIDTH)] : [1440, 390])) {
    const context = activeContext = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await context.tracing.start({ screenshots: true, snapshots: true });
    let mode = 'live';
    let submissions = 0;
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.fulfill({ status: 204, body: '' });
      if (!url.pathname.startsWith('/api/')) return route.continue();
      if (url.pathname === '/api/applications' && route.request().method() === 'POST') {
        submissions++;
        if (mode === '404') return route.fulfill({ status: 404, contentType: 'text/html', body: 'Not found' });
        if (mode === '503') return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"api-offline"}' });
      }
      return route.fulfill({ response: await route.fetch({ url: apiBase + url.pathname + url.search }) });
    });
    const page = activePage = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/careers?lang=en');
    // Larger fallback font metrics must not let a native select's intrinsic
    // option width push the mobile page beyond the viewport.
    const languagePicker = page.locator('#hiring-language');
    await languagePicker.evaluate(el => { el.style.fontSize = '24px'; });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Language picker must fit with larger fallback font metrics');
    await languagePicker.evaluate(el => { el.style.fontSize = ''; });
    const form = page.locator('form[aria-label="Sales representative application"]');
    await form.locator('button[type=submit]').click();
    await page.getByRole('alert').waitFor();
    assert.equal(submissions, 0, 'Invalid form reached the API');
    await form.locator('[name=name]').fill(`Synthetic Applicant ${width}`);
    await form.locator('[name=email]').fill(`applicant-${width}@example.invalid`);
    await form.locator('[name=market]').selectOption({ index: 1 });
    await form.locator('[name=workAuthorization]').check();
    // Reproduce a missing production route and offline API: visible error, no receipt.
    for (const failure of ['404', '503']) {
      mode = failure;
      await form.locator('button[type=submit]').click();
      await page.getByRole('alert').filter({ hasText: 'not submitted' }).waitFor();
      assert.equal(new URL(page.url()).pathname, '/careers');
      assert.equal(await form.locator('[name=name]').inputValue(), `Synthetic Applicant ${width}`);
      assert.ok(await page.getByRole('alert').locator('a[href^="mailto:"]').count());
    }
    mode = 'live';
    // Older devices without AbortSignal.timeout must still be able to apply.
    await page.evaluate(() => { AbortSignal.timeout = undefined; });
    await form.locator('[name=name]').press('Enter');
    await page.waitForURL('**/intake?code=FM-APP-*');
    await page.getByRole('status').filter({ hasText: 'awaiting owner review' }).waitFor();
    const code = new URL(page.url()).searchParams.get('code');
    const applications = JSON.parse(await fs.readFile(path.join(scratch, 'data/applications.json'), 'utf8'));
    assert.equal(applications.filter(a => a.code === code).length, 1);
    assert.equal(applications.find(a => a.code === code).status, 'pending');
    for (const status of ['approved', 'onboarded', 'rejected']) {
      const changed = await fetch(apiBase + '/api/applications/status', { method: 'POST', headers: {
        'content-type': 'application/json', authorization: `Bearer ${session.token}`,
      }, body: JSON.stringify({ code, status }) });
      assert.equal(changed.status, 200);
      await page.reload();
      const expected = { approved: 'Application approved', onboarded: 'Onboarding recorded', rejected: 'not selected' }[status];
      try { await page.getByRole('status').filter({ hasText: expected }).waitFor({ timeout: 10000 }); }
      catch (error) { console.error('Stage failure', status, await page.locator('body').innerText(), await (await fetch(apiBase + '/api/applications/verify?code=' + code)).text()); throw error; }
    }
    const forbidden = await fetch(apiBase + '/api/applications/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, status: 'approved' }) });
    assert.equal(forbidden.status, 401, 'Applicants must not approve themselves');
    for (const route of ['/careers?lang=en', '/', '/contact', '/pricing', '/pay', '/portal']) {
      await page.goto(base + route);
      await page.locator('footer').waitFor();
      assert.doesNotMatch(await page.locator('body').innerText(), /337\D*523\D*0423/);
      assert.equal(await page.locator('a[href^="tel:"]').count(), 0);
      assert.ok(await page.locator('a[href^="mailto:"]').count());
      const layout = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
        offenders: [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1)
          .slice(0, 15).map(el => ({ tag: el.tagName, class: el.className, right: el.getBoundingClientRect().right,
            width: el.getBoundingClientRect().width, minWidth: getComputedStyle(el).minWidth })) }));
      assert.ok(layout.scrollWidth <= layout.width + 1, `Overflow at ${width} ${route}: ${JSON.stringify(layout)}`);
    }
    await page.goto(base + '/careers?lang=en');
    await page.locator('#apply-form').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(artifacts, `careers-${width}.png`), fullPage: true });
    assert.deepEqual(errors, []);
    await context.tracing.stop({ path: path.join(artifacts, `journey-${width}.zip`) });
    await context.close();
    activeContext = null;
    activePage = null;
    console.log(`PASS ${width}px: validation, 404/503 recovery, Enter submission, persisted receipt, intake, owner stages, phone removal, no overflow`);
  }
} catch (error) {
  const message = String(error?.stack || error);
  await fs.writeFile(path.join(artifacts, 'failure.txt'), message + '\n');
  if (activePage && !activePage.isClosed()) {
    await activePage.screenshot({ path: path.join(artifacts, 'failure.png'), fullPage: true }).catch(() => {});
    await fs.writeFile(path.join(artifacts, 'failure-page.txt'), await activePage.locator('body').innerText().catch(() => 'Page unavailable'));
  }
  if (activeContext) await activeContext.tracing.stop({ path: path.join(artifacts, 'failure-trace.zip') }).catch(() => {});
  if (process.env.GITHUB_ACTIONS) console.error('::error title=Hiring regression::' + message.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A'));
  throw error;
} finally {
  if (browser) await browser.close();
  for (const child of children) child.kill('SIGTERM');
  await fs.rm(scratch, { recursive: true, force: true });
}

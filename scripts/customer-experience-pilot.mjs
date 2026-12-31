/* Real Chromium pilot against a disposable static preview. No production API,
 * charges, messages or customer data. Run build + test:features first. */
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { brotliDecompressSync } from 'node:zlib';
import os from 'node:os';
import { stripVTControlCharacters } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium as browserType } from 'playwright-core';
import chromium from '@sparticuz/chromium';

const root = path.resolve('.');
const artifacts = path.join(root, '.customer-pilot');
await fs.mkdir(artifacts, { recursive: true });
const port = 5199;
const base = `http://127.0.0.1:${port}`;
// Own this server: do not accidentally exercise a deployed or existing API.
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
let output = '';
server.stdout.on('data', b => { output += b; });
server.stderr.on('data', b => { output += b; });
let browser;
let runtimeDir;
const results = [];
const failures = [];
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { cleanup(); reject(new Error(`Preview startup timed out: ${output}`)); }, 15000);
    const onData = () => { if (stripVTControlCharacters(output).includes(`${port}/`)) { cleanup(); resolve(); } };
    const onExit = code => { cleanup(); reject(new Error(`Preview exited ${code}: ${output}`)); };
    function cleanup() { clearTimeout(timeout); server.stdout.off('data', onData); server.off('exit', onExit); }
    server.stdout.on('data', onData); server.once('exit', onExit); onData();
  });
  // The npm-distributed Chromium includes NSS/NSPR libraries; unpack them
  // explicitly on minimal Linux images as well as serverless runtimes.
  runtimeDir = await fs.mkdtemp(path.join(os.tmpdir(), 'forge-browser-'));
  const archive = path.join(runtimeDir, 'libs.tar');
  await fs.writeFile(archive, brotliDecompressSync(await fs.readFile(path.join(root, 'node_modules/@sparticuz/chromium/bin/al2023.tar.br'))));
  execFileSync('tar', ['-xf', archive, '-C', runtimeDir]);
  const args = chromium.args.filter(arg => !['--disable-web-security', '--allow-running-insecure-content', '--single-process'].includes(arg));
  browser = await browserType.launch({ executablePath: await chromium.executablePath(), args, headless: true,
    env: { ...process.env, LD_LIBRARY_PATH: `${path.join(runtimeDir, 'lib')}:${process.env.LD_LIBRARY_PATH || ''}` } });
  // A host-level 404 must not be confused with the API's explicit no-match.
  for (const scenario of [
    { id: 'portal-host-404', response: { status: 404, contentType: 'text/html', body: '<html>404: NOT_FOUND</html>' }, expected: /couldn't reach the order desk/i },
    { id: 'portal-api-404', response: { status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'no-match' }) }, expected: /No order matches/i },
    { id: 'portal-other-json-404', response: { status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'not-found' }) }, expected: /couldn't reach the order desk/i },
    { id: 'portal-api-503', response: { status: 503, contentType: 'application/json', body: '{}' }, expected: /couldn't reach the order desk/i },
  ]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.fulfill({ status: 204, body: '' });
      if (url.pathname === '/api/orders/lookup') return route.fulfill(scenario.response);
      if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, body: '' });
      return route.continue();
    });
    try {
      await page.goto(base + '/portal');
      await page.getByPlaceholder('FM- (32-character order code)').fill('FM-00000000000000000000000000000000');
      await page.getByPlaceholder('you@example.com').fill('pilot@example.com');
      await page.getByRole('button', { name: /Find my order/ }).click();
      await page.getByText(scenario.expected).waitFor({ timeout: 12000 });
      await page.screenshot({ path: path.join(artifacts, `${scenario.id}.png`), animations: 'disabled' });
      results.push({ fixture: scenario.id, passed: true, checks: ['order lookup error classification'] });
    } catch (error) {
      failures.push({ fixture: scenario.id, error: error.stack || String(error) });
    } finally {
      await context.close();
    }
  }
  // A healthy order desk still exposes the normal order-request action.
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.fulfill({ status: 204, body: '' });
      if (url.pathname === '/api/health') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, stripe: false, checkoutFallback: false }) });
      if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, body: '' });
      return route.continue();
    });
    try {
      await page.goto(base + '/builder?template=charter-tide-table&pages=5&sample=Pilot%20Charter');
      await page.frameLocator('iframe[title="Draft site preview"]').locator('[data-page="home"]').waitFor({ timeout: 20000 });
      await page.getByRole('checkbox', { name: /I reviewed the current page/ }).check();
      await page.getByRole('button', { name: /Order this build/ }).click();
      await page.getByRole('button', { name: /Submit order request/ }).waitFor({ timeout: 12000 });
      assert.equal(await page.getByText(/Card checkout is offline/).count(), 0);
      results.push({ fixture: 'healthy-order-desk', passed: true, checks: ['normal checkout action remains available'] });
    } catch (error) {
      failures.push({ fixture: 'healthy-order-desk', error: error.stack || String(error) });
    } finally {
      await context.close();
    }
  }
  const fixtures = [
    { id: 'quick-desktop', width: 1440, route: '/quickstart', name: "Bayou Pilot Barber's", quick: true },
    { id: 'quick-mobile', width: 390, route: '/quickstart', name: 'Bayou Pilot Kitchen', quick: true },
    { id: 'charter-desktop', width: 1440, route: '/builder?template=charter-tide-table&pages=5&sample=Pilot%20Charter', name: 'Pilot Charter' },
    { id: 'service-mobile', width: 390, route: '/builder?template=storm-parish-ready&pages=5&sample=Pilot%20Service', name: 'Pilot Service' },
  ];
  for (const fixture of (process.env.FORGE_PILOT_SCOPE === 'projects' ? [] : fixtures)) {
    const context = await browser.newContext({ viewport: { width: fixture.width, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.tracing.start({ screenshots: true, snapshots: true });
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.fulfill({ status: 204, body: '' });
      if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'pilot-api-disabled' }) });
      return route.continue();
    });
    try {
      await page.goto(base + fixture.route);
      if (fixture.quick) {
        await page.getByRole('button', { name: /^5 pages/ }).click();
        await page.getByRole('button', { name: /Next — add my details/ }).click();
        await page.getByLabel('Business name').fill(fixture.name);
        await page.getByLabel('Phone *').fill('(337) 555-0188');
        await page.getByLabel('City', { exact: true }).fill('Lafayette');
        await page.getByRole('button', { name: /See my site/ }).click();
        const quickFrame = page.frameLocator('iframe[title="Your website preview"]');
        await quickFrame.locator('[data-page="home"]').waitFor();
        assert.equal(await quickFrame.locator('[data-page]').count(), 5);
        assert.ok((await quickFrame.locator('body').innerText()).includes(fixture.name));
        await page.screenshot({ path: path.join(artifacts, `${fixture.id}-quick.png`), fullPage: true });
        await page.getByRole('link', { name: /Edit & checkout/ }).click();
      }
      const frame = page.frameLocator('iframe[title="Draft site preview"]');
      await frame.locator('[data-page="home"]').waitFor({ timeout: 15000 });
      assert.equal(await frame.locator('[data-page]').count(), 5);
      await page.screenshot({ path: path.join(artifacts, `${fixture.id}-before.png`), fullPage: true });
      const order = page.getByRole('button', { name: /Order this build/ });
      const beforePrice = await order.innerText();
      await page.getByRole('button', { name: /^Features \d/ }).click();
      const dialog = page.getByRole('dialog', { name: 'The Feature Closet' });
      await dialog.waitFor();
      const card = dialog.locator('article').filter({ has: page.getByRole('heading', { name: 'Smart Gallery', exact: true }) });
      await card.getByRole('button', { name: 'Selected', exact: true }).click();
      assert.equal(await frame.locator('[data-fm-sec="gallery"]').count(), 0);
      assert.equal(await frame.locator('[data-page]').count(), 5, 'Removing a capability must not remove a page');
      assert.equal(await order.innerText(), beforePrice, 'Removing an included capability must not reduce base price');
      await page.screenshot({ path: path.join(artifacts, `${fixture.id}-closet.png`), fullPage: true });
      await page.keyboard.press('Escape');
      assert.equal(await dialog.count(), 0);
      // Navigate every existing page after removing the block.
      const ids = await frame.locator('[data-page]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-page')));
      for (const id of ids) {
        await frame.locator(`a[data-nav="${id}"]`).first().click();
        assert.equal(await frame.locator('[data-page]:visible').count(), 1);
        assert.equal(await frame.locator(`[data-page="${id}"]`).isVisible(), true);
      }
      await page.getByRole('button', { name: /^Features \d/ }).click();
      await card.getByRole('button', { name: 'Add feature', exact: true }).click();
      assert.equal(await frame.locator('[data-fm-sec="gallery"]').count(), 1);
      assert.equal(await order.innerText(), beforePrice);
      await dialog.getByRole('button', { name: /Done — view my website/ }).click();
      // A review acknowledgement must not grant access to unpaid exports.
      await page.getByRole('checkbox', { name: /I reviewed the current page/ }).check();
      assert.equal(await page.getByRole('button', { name: /Download full site/ }).isDisabled(), true);
      assert.equal(await order.isEnabled(), true);
      const overflow = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 5).map(el => ({ tag: el.tagName, class: el.className, right: el.getBoundingClientRect().right })));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `Outer page overflows the viewport: ${JSON.stringify(overflow)}`);
      const frameOverflow = await frame.locator('html').evaluate(el => el.scrollWidth > el.clientWidth + 1);
      assert.equal(frameOverflow, false, 'Generated site overflows its frame');
      assert.deepEqual(errors, [], 'Browser runtime exceptions');
      await page.screenshot({ path: path.join(artifacts, `${fixture.id}-after.png`), fullPage: true });
      await order.click();
      await page.getByText(/Card checkout is offline/).waitFor();
      // Offline guardrail, revised with the owner (2026-12-29, "I still can't
      // get paid"): the Builder dead-ended on frontend-only deployments, so
      // it now routes buyers to the existing manual-payment path on /pay.
      // What must still never happen offline: a pretend secure-checkout
      // button, direct payment links in the modal, or unlocked files
      // (asserted above via the disabled download).
      assert.equal(await page.getByRole('link', { name: /Cash App|PayPal|Pay .* securely/i }).count(), 0, 'Do not offer direct payment links in the Builder while the API is unavailable');
      assert.equal(await page.getByRole('button', { name: /Submit order request|Continue to secure checkout/ }).count(), 0);
      assert.ok(await page.getByRole('link', { name: /Manual payment options/ }).isVisible(), 'Offline checkout routes to manual payment options');
      await page.screenshot({ path: path.join(artifacts, `${fixture.id}-offline-checkout.png`), animations: 'disabled' });
      results.push({ fixture: fixture.id, passed: true, pages: 5, basePriceBefore: beforePrice, basePriceAfter: await order.innerText(), checks: ['real preview', 'feature toggle', 'stable pages and price', 'page navigation', 'payment gate', 'offline card checkout blocked, manual options routed', 'no horizontal overflow', 'no runtime exceptions'] });
    } catch (error) {
      failures.push({ fixture: fixture.id, error: error.stack });
      await page.screenshot({ path: path.join(artifacts, `${fixture.id}-failure.png`), fullPage: true }).catch(() => {});
    } finally {
      await context.tracing.stop({ path: path.join(artifacts, `${fixture.id}-trace.zip`) });
      await context.close();
    }
  }
  // Template-library journey: click a template card, preview a rendered website,
  // navigate its real pages, flip templates, then carry that choice into Builder.
  const bookContext = await browser.newContext({ viewport: { width: 1440, height: 980 }, reducedMotion: 'reduce' });
  await bookContext.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.fulfill({ status: 204, body: '' });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"pilot-api-disabled"}' });
    return route.continue();
  });
  const bookPage = await bookContext.newPage();
  bookPage.setDefaultTimeout(15000);
  const bookErrors = [];
  bookPage.on('pageerror', error => bookErrors.push(error.message));
  try {
    await bookPage.goto(`${base}/templates`);
    await bookPage.getByRole('button', { name: /Every page/i }).click();
    const card = bookPage.locator('article.fm-card').first();
    const buildHref = await card.getByRole('link', { name: /Build/i }).getAttribute('href');
    const expectedId = new URL(buildHref, base).searchParams.get('template');
    await card.getByRole('button', { name: /Open live/i }).click();
    const frame = bookPage.frameLocator('iframe[title$="live preview"]');
    await frame.locator('body').waitFor();
    const firstId = new URL(bookPage.url()).searchParams.get('t');
    const firstName = (await frame.locator('h1').first().innerText()).trim();
    const pageIds = await frame.locator('[data-page]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-page')));
    assert.equal(firstId, expectedId, 'Clicking a template card must open that exact template');
    assert.ok(firstName, 'The preview must contain a rendered business site, not a screenshot');
    assert.equal(await frame.locator('[data-fm-draft-note]').count(), 1, 'Sample claims must remain marked as draft');
    assert.equal(await frame.locator('[data-contact-form]').count(), 0, 'Unverified lead delivery must not ship as an active form');
    const heroCtaLabel = (await frame.locator('.hero-cta a[data-nav="contact"]').innerText()).trim();
    assert.doesNotMatch(heroCtaLabel, /^(Book|Reserve|Order|Shop|Buy|Schedule)\b/i, 'Contact links must not promise an unavailable transaction or booking integration');
    assert.equal(pageIds.length, 3, 'The template preview must render the selected site size');

    await bookPage.getByRole('button', { name: /Open this website/i }).click();
    for (const id of pageIds.filter(id => id !== 'home')) {
      const nav = frame.locator(`a[data-nav="${id}"]`).first();
      assert.equal(await nav.count(), 1, `The live site must link to ${id}`);
      await nav.click();
      assert.deepEqual(await frame.locator('[data-page]:visible').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-page'))), [id], `Clicking ${id} must open that rendered page`);
    }
    await bookPage.getByRole('button', { name: /Back to the book/i }).click();
    await bookPage.getByRole('button', { name: /Next page/i }).click();
    await bookPage.waitForFunction(id => new URL(location.href).searchParams.get('t') !== id, firstId);
    const selectedId = new URL(bookPage.url()).searchParams.get('t');
    assert.notEqual(selectedId, firstId, 'Turning the page must load a different template');
    const selectedFrame = bookPage.frameLocator('iframe[title$="live preview"]');
    await selectedFrame.locator('body').waitFor();
    const selectedName = (await selectedFrame.locator('h1').first().innerText()).trim();

    await bookPage.getByRole('link', { name: /Make it mine/i }).click();
    const nameField = bookPage.getByLabel('Business name');
    await nameField.waitFor();
    assert.equal(new URL(bookPage.url()).searchParams.get('template'), selectedId, 'Builder handoff must preserve the chosen template');
    assert.equal(new URL(bookPage.url()).searchParams.get('pages'), '3', 'Builder handoff must preserve site size');
    assert.equal(new URL(bookPage.url()).searchParams.get('sample'), selectedName, 'Builder handoff must preserve the sample site name');
    assert.equal(await nameField.inputValue(), selectedName);
    const draft = bookPage.frameLocator('iframe[title="Draft site preview"]');
    await draft.locator('[data-page="home"]').waitFor({ timeout: 15000 });
    assert.equal(await draft.locator('[data-page]').count(), 3, 'The selected site must still render in Builder');
    assert.deepEqual(bookErrors, [], 'Template browse/build browser runtime exceptions');
    results.push({ fixture: 'template-book', passed: true, templateId: selectedId, pages: 3, checks: ['template-card click opens that exact HTML site', 'draft disclosure visible', 'no unverified lead form', 'contact CTA avoids unsupported booking/commerce claims', 'live page navigation', 'template turn changes the site', 'Make it mine preserves template, name and size'] });
  } catch (error) {
    failures.push({ fixture: 'template-book', error: error.stack });
  } finally {
    await bookContext.close();
  }

  // Same browser storage, two builds: one project's choices must not leak.
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.fulfill({ status: 204, body: '' });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"pilot-api-disabled"}' });
    return route.continue();
  });
  const projectPage = await context.newPage();
  projectPage.setDefaultTimeout(12000);
  await context.tracing.start({ screenshots: true, snapshots: true });
  try {
    const frame = projectPage.frameLocator('iframe[title="Draft site preview"]');
    const visit = async id => {
      await projectPage.goto(`${base}/builder?project=${id}&pages=5&sample=Project%20Pilot`);
      await frame.locator('[data-page="home"]').waitFor({ timeout: 15000 });
    };
    await visit('pilot-project-a');
    await projectPage.getByRole('button', { name: /^Features \d/ }).click();
    const dialog = projectPage.getByRole('dialog', { name: 'The Feature Closet' });
    const gallery = dialog.locator('article').filter({ has: projectPage.getByRole('heading', { name: 'Smart Gallery', exact: true }) });
    await gallery.getByRole('button', { name: 'Selected', exact: true }).click();
    await projectPage.keyboard.press('Escape');
    assert.equal(await frame.locator('[data-fm-sec="gallery"]').count(), 0);
    await visit('pilot-project-b');
    assert.equal(await frame.locator('[data-fm-sec="gallery"]').count(), 1, 'Project B inherited project A selections');
    await visit('pilot-project-a');
    assert.equal(await frame.locator('[data-fm-sec="gallery"]').count(), 0, 'Project A lost its selections');
    await projectPage.reload();
    await frame.locator('[data-page="home"]').waitFor({ timeout: 15000 });
    assert.equal(await frame.locator('[data-fm-sec="gallery"]').count(), 0);
    assert.equal(await frame.locator('[data-page]').count(), 5);
    await projectPage.screenshot({ path: path.join(artifacts, 'project-isolation.png'), fullPage: true });
    results.push({ fixture: 'project-isolation', passed: true, checks: ['two projects in one browser', 'return to saved project', 'reload persistence', 'stable pages'] });
    await projectPage.evaluate(() => localStorage.setItem('fm_feature_set', JSON.stringify(['faq'])));
    await visit('pilot-legacy-a');
    assert.equal(await frame.locator('[data-fm-sec="gallery"]').count(), 0, 'Legacy choices were not imported');
    assert.equal(await projectPage.evaluate(() => localStorage.getItem('fm_feature_set')), null);
    await visit('pilot-legacy-b');
    assert.equal(await frame.locator('[data-fm-sec="gallery"]').count(), 1, 'Legacy choices leaked into the next project');
    await projectPage.goto(`${base}/builder?pages=5&sample=Automatic%20Project`);
    await frame.locator('[data-page="home"]').waitFor({ timeout: 15000 });
    const generatedId = new URL(projectPage.url()).searchParams.get('project');
    assert.match(generatedId || '', /^project-[a-f0-9]{32}$/);
    await projectPage.reload();
    await frame.locator('[data-page="home"]').waitFor({ timeout: 15000 });
    assert.equal(new URL(projectPage.url()).searchParams.get('project'), generatedId);
    results.push({ fixture: 'project-migration', passed: true, checks: ['one-time legacy import', 'new projects keep defaults', 'automatic project ID', 'stable ID on reload'] });
  } catch (error) {
    failures.push({ fixture: 'project-isolation', error: error.stack });
  } finally {
    await context.tracing.stop({ path: path.join(artifacts, 'project-isolation-trace.zip') });
    await context.close();
  }

} catch (error) {
  failures.push({ fixture: 'pilot-infrastructure', error: error.stack || String(error) });
} finally {
  await browser?.close();
  server.kill('SIGTERM');
  if (runtimeDir) await fs.rm(runtimeDir, { recursive: true, force: true });
  await fs.writeFile(path.join(artifacts, 'results.json'), JSON.stringify({ results, failures, limits: ['Synthetic businesses only', 'External requests blocked', 'API disabled; no real orders, messages or charges', 'Export output tested separately by test:features; paid download flow not exercised', 'Screenshots are evidence for human review, not an automated design-quality verdict'] }, null, 2));
}
console.log(`${results.length} browser journeys passed; ${failures.length} failed. Artifacts: .customer-pilot/`);
if (failures.length) {
  console.error(failures);
  if (process.env.GITHUB_ACTIONS === 'true') {
    const escape = value => String(value).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
    for (const failure of failures) console.log(`::error title=Browser pilot ${escape(failure.fixture)}::${escape(failure.error)}`);
  }
  process.exitCode = 1;
}

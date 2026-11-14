import { build } from 'vite';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const dir = path.resolve('.smoke/features');
await fs.mkdir(dir, { recursive: true });
await fs.writeFile(path.join(dir, 'entry.ts'), `export { renderSite, renderMulti } from '../../src/lib/renderSite';
export { templates } from '../../src/data/templates';
export { previewContent } from '../../src/lib/preview';
export { featureAddOnTotal } from '../../src/lib/buildPricing';
export { priceFor } from '../../src/config/site';
export { FEATURE_CLOSET, DEFAULT_FEATURES, featurePrice } from '../../src/data/featureCloset';
export { resolveIntake } from '../../src/lib/intake';
export * from '../../src/lib/projectFeatures';`);
await build({ configFile: false, logLevel: 'error', build: { emptyOutDir: false, outDir: dir,
  lib: { entry: path.join(dir, 'entry.ts'), formats: ['es'], fileName: () => 'test.mjs' } } });
const { renderSite, renderMulti, templates, previewContent, featureAddOnTotal, priceFor, FEATURE_CLOSET, DEFAULT_FEATURES, featurePrice, resolveIntake, loadProjectFeatures, saveProjectFeatures, featureStorageKey, validProjectId } = await import(path.join(dir, 'test.mjs'));
const t = templates[0], c = previewContent(t);
const all = ['gallery', 'testimonials', 'faq', 'lead-form', 'social-share', 'map'];
for (const pages of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  for (const features of [[], all, ["gallery"], ["lead-form", "faq"]]) {
    const html = renderSite(t, c, { pageCount: pages, features });
    const doc = new JSDOM(html).window.document;
    assert.equal(doc.querySelectorAll('[data-page]').length, pages === 1 ? 0 : pages, `Preview must retain ${pages} pages`);
    for (const [feature, selector] of [['gallery', '[data-fm-sec="gallery"]'], ['testimonials', '[data-fm-sec="reviews"]'], ['faq', '[data-fm-sec="faq"]'], ['lead-form', '[data-contact-form]'], ['social-share', '.fm-share-trigger']]) {
      const expected = feature === 'lead-form' ? false : features.includes(feature);
      assert.equal(!!doc.querySelector(selector), expected, `${pages} pages ${feature}`);
    }
    assert.equal(html.includes('script data-forge-contact'), false, 'Roadmap lead capture must not ship a form handler');
    assert.equal(html.includes('script data-forge-share'), features.includes('social-share'));
    const files = renderMulti(t, c, pages, undefined, true, features);
    assert.equal(Object.keys(files).length, pages, 'Feature removal must not remove exported pages');
    assert.deepEqual(Object.keys(files), Object.keys(renderMulti(t, c, pages)), 'Feature removal must preserve URLs');
    const base = priceFor(pages);
    const included = [{ price: 0 }, { price: 0 }];
    const paidFixture = { price: 150 }; // Synthetic: no unfinished feature is made orderable.
    assert.equal(base + featureAddOnTotal(included), base);
    assert.equal(base + featureAddOnTotal([]), base);
    assert.equal(base + featureAddOnTotal([...included, paidFixture]), base + 150);
    const withPaid = [...included, paidFixture];
    assert.equal(base + featureAddOnTotal(withPaid.filter(f => f !== paidFixture)), base);
    assert.equal(base + featureAddOnTotal(withPaid.filter(f => f !== included[0])), base + 150);
    const combined = Object.values(files).join('');
    for (const feature of ['gallery', 'reviews', 'faq']) {
      assert.equal(combined.includes(`data-fm-sec="${feature}"`), features.includes(feature === "reviews" ? "testimonials" : feature), `ZIP ${pages} ${feature}`);
    }
    for (const [name, file] of Object.entries(files)) {
      const doc = new JSDOM(file).window.document;
      for (const a of doc.querySelectorAll('a[data-nav]')) {
        const href = a.getAttribute('href');
        if (href.endsWith('.html')) assert.ok(files[href], `Broken export link ${name} -> ${href}`);
      }
    }
  }
}

// Roadmap integrations cannot leak back into previews, even through stale saved selections.
const leadForm = FEATURE_CLOSET.find(feature => feature.id === 'lead-form');
assert.ok(leadForm, 'Lead Capture Form must remain listed with its real delivery status');
assert.equal(leadForm.state, 'roadmap');
assert.equal(featurePrice(leadForm).orderable, false);
assert.ok(!DEFAULT_FEATURES.includes('lead-form'));
assert.ok(DEFAULT_FEATURES.includes('map'));

// A ready Location & Directions block creates a direct external search link only when selected and supplied an address.
const mapAddress = '201 Maple Avenue, Allen, TX 75002';
const mapContent = { ...c, address: mapAddress };
const mapDoc = new JSDOM(renderSite(t, mapContent, { pageCount: 3, features: ['map'] })).window.document;
const directions = mapDoc.querySelector('[data-map-directions]');
assert.ok(directions, 'The selected map feature must render a directions link');
const directionsUrl = new URL(directions.getAttribute('href'));
assert.equal(directionsUrl.origin, 'https://www.google.com');
assert.equal(directionsUrl.pathname, '/maps/dir/');
assert.equal(directionsUrl.searchParams.get('api'), '1');
assert.equal(directionsUrl.searchParams.get('destination'), mapAddress);
assert.equal(directions.target, '_blank');
assert.equal(directions.rel, 'noopener noreferrer');
assert.ok(new JSDOM(renderSite(t, mapContent, { pageCount: 3 })).window.document.querySelector('[data-map-directions]'), 'The ready map block must be on by default when an address is supplied');
assert.equal(new JSDOM(renderSite(t, mapContent, { pageCount: 3, features: [] })).window.document.querySelector('[data-map-directions]'), null, 'Disabled map feature must not render directions');
assert.equal(new JSDOM(renderSite(t, { ...c, address: '' }, { pageCount: 3, features: ['map'] })).window.document.querySelector('[data-map-directions]'), null, 'No directions link may be generated from an empty address');
assert.equal(new JSDOM(renderSite(t, { ...c, address: '[Add your street address]' }, { pageCount: 3, features: ['map'] })).window.document.querySelector('[data-map-directions]'), null, 'No directions link may be generated from a placeholder address');

// Intake explanations should describe an unverified goal as draft intent, not as a working integration.
const intakeResult = resolveIntake({ kind: '', name: 'Sample barber', goal: 'book', vibe: 'bold', words: '', pages: 3 });
assert.match(intakeResult.reason, /draft wording/i);
assert.doesNotMatch(intakeResult.reason, /Book a chair|Order online|Reserve a table/i);

// Contact-bound hero CTAs must not claim that unavailable booking, ordering, or reservation systems are present.
const unsupportedAction = /\b(book|booking|appointment|schedule|reserve|reservation|order|online|shop|buy|purchase|pickup|pre[- ]?order|waitlist|available|availability|day pass)\b/i;
const safeContactLabel = /^(?:Ask about (?:appointments|reservations|ordering|availability)|View contact details)$/;
const unsupportedTemplates = templates.filter(theme => unsupportedAction.test(theme.cta ?? ''));
assert.ok(unsupportedTemplates.length > 0, 'The CTA regression must cover the existing template catalog');
for (const theme of unsupportedTemplates) {
  const doc = new JSDOM(renderSite(theme, previewContent(theme), { pageCount: 3 })).window.document;
  const cta = doc.querySelector('.hero-cta a[data-nav="contact"]');
  assert.ok(cta, `${theme.id} must retain a contact path`);
  assert.match(cta.textContent.trim(), safeContactLabel, `${theme.id} must not promise an unavailable booking/commerce action`);
}
console.log(`Feature rendering, ZIP navigation, safe CTAs (${unsupportedTemplates.length} templates), map directions and pricing invariants passed.`);

// Isolated preference records, including a one-time import of legacy choices.
const records = new Map();
const storage = { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value), removeItem: key => records.delete(key) };
storage.setItem('fm_feature_set', JSON.stringify(['faq', 'unknown', 'booking', 'faq']));
const migrated = loadProjectFeatures(storage, 'project-first');
assert.ok(migrated.includes('faq'));
assert.ok(!migrated.includes('gallery'));
assert.ok(!migrated.includes('booking') && !migrated.includes('unknown'));
assert.equal(records.has('fm_feature_set'), false);
assert.ok(loadProjectFeatures(storage, 'project-second').includes('gallery'), 'Legacy choices must not seed every new project');
assert.equal(saveProjectFeatures(storage, 'project-second', ['gallery']), true);
assert.deepEqual(loadProjectFeatures(storage, 'project-first'), migrated);
assert.equal(saveProjectFeatures(storage, 'project-first', []), true);
assert.deepEqual(loadProjectFeatures(storage, 'project-first').sort(), ['map', 'mobile', 'seo-basics']);
assert.ok(loadProjectFeatures(storage, 'project-second').includes('gallery'));
storage.setItem(featureStorageKey('project-broken'), '{broken json');
assert.ok(loadProjectFeatures(storage, 'project-broken').includes('gallery'));
assert.equal(validProjectId('../not-valid'), false);
const denied = { getItem() { throw Error('denied'); }, setItem() { throw Error('quota'); }, removeItem() { throw Error('denied'); } };
assert.ok(loadProjectFeatures(denied, 'project-first').length > 0);
assert.equal(saveProjectFeatures(denied, 'project-first', []), false);
const quota = { ...storage, setItem() { throw Error('quota'); } };
storage.setItem('fm_feature_set', JSON.stringify(['faq']));
loadProjectFeatures(quota, 'project-quota');
assert.ok(records.has('fm_feature_set'), 'Failed migration must keep the original preference');
console.log('Project isolation, legacy import, empty selections, malformed records and unavailable storage checks passed.');

// Cleanup denial must not undo a successfully saved migration or seed another build.
storage.setItem('fm_feature_set', JSON.stringify(['faq']));
const refusesCleanup = { ...storage, removeItem() { throw Error('cleanup denied'); } };
const cleanupMigration = loadProjectFeatures(refusesCleanup, 'project-cleanup');
assert.ok(!cleanupMigration.includes('gallery'), 'Cleanup denial replaced migrated choices with defaults');
assert.deepEqual(loadProjectFeatures(storage, 'project-cleanup'), cleanupMigration);
assert.ok(loadProjectFeatures(storage, 'project-after-cleanup').includes('gallery'), 'A consumed legacy preference seeded another project');
console.log('Migration cleanup denial preserves project choices without leaking to another project.');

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
export * from '../../src/lib/projectFeatures';`);
await build({ configFile: false, logLevel: 'error', build: { emptyOutDir: false, outDir: dir,
  lib: { entry: path.join(dir, 'entry.ts'), formats: ['es'], fileName: () => 'test.mjs' } } });
const { renderSite, renderMulti, templates, previewContent, featureAddOnTotal, priceFor, loadProjectFeatures, saveProjectFeatures, featureStorageKey, validProjectId } = await import(path.join(dir, 'test.mjs'));
const t = templates[0], c = previewContent(t);
const all = ['gallery', 'testimonials', 'faq', 'lead-form', 'social-share'];
for (const pages of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  for (const features of [[], all, ["gallery"], ["lead-form", "faq"]]) {
    const html = renderSite(t, c, { pageCount: pages, features });
    const doc = new JSDOM(html).window.document;
    assert.equal(doc.querySelectorAll('[data-page]').length, pages === 1 ? 0 : pages, `Preview must retain ${pages} pages`);
    for (const [feature, selector] of [['gallery', '[data-fm-sec="gallery"]'], ['testimonials', '[data-fm-sec="reviews"]'], ['faq', '[data-fm-sec="faq"]'], ['lead-form', '[data-contact-form]'], ['social-share', '.fm-share-trigger']]) {
      assert.equal(!!doc.querySelector(selector), features.includes(feature), `${pages} pages ${feature}`);
    }
    assert.equal(html.includes('script data-forge-contact'), features.includes('lead-form'));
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
console.log('Feature rendering and ZIP navigation checks passed for all 1–10 page packages; base/add-on pricing invariants passed.');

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

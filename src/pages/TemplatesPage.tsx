import { useState } from 'react';
import { Flame, Search, SlidersHorizontal } from 'lucide-react';
import { templates } from '../data/templates';
import TemplateCard from '../components/TemplateCard';

const categories = ['All', ...Array.from(new Set(templates.map((t) => t.category)))];
const priceRanges = [
  { label: 'All Prices', min: 0, max: Infinity },
  { label: 'Under $250', min: 0, max: 250 },
  { label: '$250 – $400', min: 250, max: 400 },
  { label: '$400+', min: 400, max: Infinity },
];

export default function TemplatesPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPriceRange, setSelectedPriceRange] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = templates.filter((t) => {
    const matchCat = selectedCategory === 'All' || t.category === selectedCategory;
    const range = priceRanges[selectedPriceRange];
    const matchPrice = t.price >= range.min && t.price <= range.max;
    const matchSearch =
      !searchQuery ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.vibe.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchPrice && matchSearch;
  });

  return (
    <div className="min-h-screen pt-24">
      {/* ── HERO ── */}
      <section className="section-dark py-16">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <span className="tag-gold px-4 py-1 rounded-full text-xs tracking-widest">CHOOSE YOUR BUILD</span>
          <h1 className="font-bebas text-6xl sm:text-8xl tracking-widest text-white mt-5">
            PICK YOUR <span className="text-gold-gradient">TEMPLATE</span>
          </h1>
          <div className="forge-divider max-w-sm mx-auto my-5" />
          <p className="text-gray-400 max-w-2xl mx-auto text-lg leading-relaxed">
            Browse our templates. Each one comes with a price tag and a detailed info card.
            Fill in your details, upload your images, hit <strong className="text-yellow-400">Save & Pay</strong> —
            and we'll have your site live within 24 hours.
          </p>
        </div>
      </section>

      {/* ── FILTERS ── */}
      <section className="section-charcoal py-8 sticky top-16 z-30 border-b border-yellow-900/20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
            {/* Search */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                className="forge-input w-full pl-10 pr-4 py-2.5 rounded-xl text-sm"
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Category filter */}
            <div className="flex items-center gap-2 flex-wrap">
              <SlidersHorizontal className="w-4 h-4 text-yellow-600 flex-shrink-0" />
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-rajdhani font-600 tracking-wider uppercase transition-all ${
                    selectedCategory === cat
                      ? 'btn-gold'
                      : 'border border-yellow-900/30 text-gray-500 hover:text-yellow-400 hover:border-yellow-700/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Price filter */}
            <select
              value={selectedPriceRange}
              onChange={(e) => setSelectedPriceRange(Number(e.target.value))}
              className="forge-input px-4 py-2.5 rounded-xl text-sm cursor-pointer"
            >
              {priceRanges.map((r, i) => (
                <option key={i} value={i}>{r.label}</option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Flame className="w-4 h-4 text-red-600" />
            <p className="text-gray-500 text-xs font-rajdhani tracking-wide">
              Showing <span className="text-yellow-400">{filtered.length}</span> template{filtered.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </section>

      {/* ── TEMPLATE GRID ── */}
      <section className="section-dark py-14">
        <div className="max-w-7xl mx-auto px-4">
          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((template) => (
                <TemplateCard key={template.id} template={template} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <Flame className="w-12 h-12 text-yellow-700 mx-auto mb-4" />
              <h3 className="font-bebas text-3xl text-gray-500 tracking-widest">NO TEMPLATES FOUND</h3>
              <p className="text-gray-600 font-rajdhani mt-2">Try adjusting your filters or search.</p>
              <button
                onClick={() => { setSelectedCategory('All'); setSelectedPriceRange(0); setSearchQuery(''); }}
                className="btn-gold mt-6 px-8 py-3 rounded-xl uppercase tracking-widest font-rajdhani font-700 text-sm"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── CUSTOM BUILD CTA ── */}
      <section className="section-charcoal py-16">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <div className="forge-card p-10 rounded-3xl border border-yellow-600/25">
            <Flame className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="font-bebas text-4xl sm:text-5xl tracking-widest text-white mb-3">
              DON'T SEE WHAT YOU WANT?
            </h2>
            <p className="text-gray-400 leading-relaxed mb-7">
              Don't force yourself into a template. Call us or email us and describe exactly
              what you're envisioning. We'll give you a custom quote and still have it live
              within 24 hours.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="tel:3372964793"
                className="btn-red px-8 py-4 rounded-xl uppercase tracking-widest font-rajdhani font-700"
              >
                📞 Call (337) 296-4793
              </a>
              <a
                href="mailto:forgemodeincorporated@gmail.com"
                className="btn-gold px-8 py-4 rounded-xl uppercase tracking-widest font-rajdhani font-700"
              >
                ✉ Email Us
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

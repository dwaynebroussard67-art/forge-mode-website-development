import { Check, Copy, Image as ImageIcon, Search, Shuffle, Tag, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Reveal, SectionHead } from "../components/ui";
import { IMAGE_LIBRARY, type ImageEntry } from "../data/imageLibrary";
import { cn } from "../utils/cn";
import "./Gallery.css";

/* ── The template gallery ─────────────────────────────────────────────
 *
 * Every photograph in the catalog, with no business name on it. Two
 * shelves, and the difference between them is the point:
 *
 *   Belongs to a trade  — literal photographs. A grooming tub is a
 *                         groomer. These are only offered where they fit,
 *                         because putting one on the wrong site would
 *                         embarrass the customer, not flatter them.
 *
 *   Works anywhere      — the ambiguous ones. A planning session, a crew
 *                         in hardhats, two owners behind a counter. These
 *                         travel between industries, and *the customer
 *                         decides what they are*. Copy the path, put it
 *                         on whatever business you run, call it what you
 *                         want.
 *
 * The filter is the whole interaction. Someone arrives thinking "I need a
 * picture of hands" or "I run a shop" — not "I need the Boutique &
 * Retail shelf" — so search runs across tags and trades together, and
 * the two buttons above it are the only categories that matter.
 */

type Shelf = "all" | "anywhere" | "belongs";

export default function Gallery() {
  const [query, setQuery] = useState("");
  const [shelf, setShelf] = useState<Shelf>("all");
  const [zoom, setZoom] = useState<ImageEntry | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const anywhere = useMemo(() => IMAGE_LIBRARY.filter((i) => !i.literal), []);
  const belongs = useMemo(() => IMAGE_LIBRARY.filter((i) => i.literal), []);

  /* Every tag in the library, most-used first — so the chips are the
   * words customers actually search by, not a taxonomy we invented. */
  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const img of IMAGE_LIBRARY) for (const t of img.tags) counts.set(t, (counts.get(t) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([t]) => t);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = shelf === "anywhere" ? anywhere : shelf === "belongs" ? belongs : IMAGE_LIBRARY;
    if (!q) return pool;
    return pool.filter(
      (img) =>
        img.alt.toLowerCase().includes(q) ||
        img.tags.some((t) => t.includes(q)) ||
        img.usedIn.some((i) => i.toLowerCase().includes(q))
    );
  }, [query, shelf, anywhere, belongs]);

  async function copyPath(img: ImageEntry) {
    try {
      await navigator.clipboard.writeText(img.src);
    } catch {
      /* Clipboard is unavailable over plain http or without permission.
       * The path is on screen either way; the button is a convenience,
       * not the only way to get it. */
    }
    setCopied(img.src);
    window.setTimeout(() => setCopied((c) => (c === img.src ? null : c)), 1600);
  }

  return (
    <div className="gal-page">
      <header className="gal-hero">
        <div className="gal-shell">
          <div className="gal-topline">
            <Link className="gal-brand" to="/" aria-label="Forge Mode Development home">
              <span className="gal-brand-mark" aria-hidden="true">FM</span>
              <span>Forge Mode <small>Development</small></span>
            </Link>
            <nav className="gal-nav" aria-label="Gallery links">
              <Link to="/templates">Templates</Link>
              <Link to="/headliners">Headliners</Link>
              <Link to="/builder">Builder</Link>
            </nav>
          </div>

          <div className="gal-intro">
            <p className="gal-eyebrow">
              <ImageIcon size={14} aria-hidden="true" /> {IMAGE_LIBRARY.length} photographs · no names on them
            </p>
            <h1>
              Every picture we have,
              <br />
              <em>and you get to say what it is.</em>
            </h1>
            <p className="gal-lede">
              None of these have a business name on them, because none of them are about a business we made up.
              {" "}
              <strong>{anywhere.length} of them fit any trade at all</strong> — a meeting, a crew, a counter, a pair of
              hands. Those are yours to name: put one on a law office or a landscaping company and it becomes that.
              The other {belongs.length} are unmistakably one job, so we only offer them where they actually belong.
            </p>
          </div>

          <div className="gal-controls">
            <div className="gal-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a trade, a subject, or a word like hands"
                aria-label="Search photographs"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="gal-shelf" role="group" aria-label="Filter by what kind of picture">
              {(
                [
                  ["all", `All ${IMAGE_LIBRARY.length}`],
                  ["anywhere", `Works anywhere · ${anywhere.length}`],
                  ["belongs", `Belongs to a trade · ${belongs.length}`],
                ] as Array<[Shelf, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={cn("gal-shelf-btn", shelf === id && "is-on")}
                  aria-pressed={shelf === id}
                  onClick={() => setShelf(id)}
                >
                  {id === "anywhere" && <Shuffle size={13} aria-hidden="true" />}
                  {label}
                </button>
              ))}
            </div>
          </div>

          {!query && (
            <div className="gal-tags">
              <span className="gal-tags-label">
                <Tag size={12} aria-hidden="true" /> Common subjects
              </span>
              {topTags.map((t) => (
                <button key={t} type="button" className="gal-tag" onClick={() => setQuery(t)}>
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <main id="main" className="gal-main">
        <div className="gal-shell">
          <p className="gal-count" aria-live="polite">
            {results.length} {results.length === 1 ? "photograph" : "photographs"}
            {shelf === "anywhere" && " · any of these can carry any business"}
            {shelf === "belongs" && " · offered only inside their own trade"}
            {query && ` · matching “${query}”`}
          </p>

          {results.length === 0 ? (
            <div className="gal-empty">
              <p>Nothing in the library matches that.</p>
              <p className="gal-empty-sub">
                Try a broader word — <button type="button" onClick={() => setQuery("hands")}>hands</button>,{" "}
                <button type="button" onClick={() => setQuery("counter")}>counter</button>, or{" "}
                <button type="button" onClick={() => { setQuery(""); setShelf("all"); }}>clear it all</button>.
              </p>
            </div>
          ) : (
            <ul className="gal-grid">
              {results.map((img, i) => (
                <li key={img.src} className="gal-card">
                  <Reveal delay={Math.min(i, 12) * 25}>
                    <button
                      type="button"
                      className="gal-shot"
                      onClick={() => setZoom(img)}
                      aria-label={`Enlarge: ${img.alt}`}
                    >
                      <img src={img.src} alt={img.alt} loading="lazy" decoding="async" />
                      {!img.literal && (
                        <span className="gal-badge" title="This one can carry any business">
                          <Shuffle size={11} aria-hidden="true" /> Any trade
                        </span>
                      )}
                    </button>
                    <div className="gal-meta">
                      <p className="gal-alt">{img.alt}</p>
                      <div className="gal-tagrow">
                        {img.tags.slice(0, 3).map((t) => (
                          <span key={t} className="gal-tagchip">{t}</span>
                        ))}
                      </div>
                      <div className="gal-cardfoot">
                        <span className="gal-uses" title={img.usedIn.join(", ")}>
                          {img.usedIn.length} {img.usedIn.length === 1 ? "trade" : "trades"}
                        </span>
                        <button
                          type="button"
                          className="gal-copy"
                          onClick={() => copyPath(img)}
                          aria-label={`Copy the path for ${img.alt}`}
                        >
                          {copied === img.src ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                          {copied === img.src ? "Copied" : "Path"}
                        </button>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          )}

          <section className="gal-note">
            <SectionHead label="How to use these" title={<>Take one. Name it what you want.</>}>
              <p>
                Every photograph here is already in the catalog, so anything you pick will sit inside a real page rather
                than a mockup. If you have your own pictures, yours win — we will place them instead, and these are here
                for the businesses that have never had a photograph taken.
              </p>
              <p>
                We do not put a brand, a name, or a logo on any of them, and we never present one as a client's own
                work. A photograph of a dog in a tub is a dog in a tub; whether that is your shop is your call, not ours.
              </p>
              <p className="gal-note-cta">
                <Link to="/templates">Browse the templates these live in</Link>
                <span aria-hidden="true">·</span>
                <Link to="/builder">Build one with a picture you picked</Link>
              </p>
            </SectionHead>
          </section>
        </div>
      </main>

      {zoom && (
        <div
          className="gal-modal"
          role="dialog"
          aria-modal="true"
          aria-label={zoom.alt}
          onClick={() => setZoom(null)}
        >
          <div className="gal-modal-inner" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="gal-modal-close" onClick={() => setZoom(null)} aria-label="Close">
              <X size={18} aria-hidden="true" />
            </button>
            <img src={zoom.src} alt={zoom.alt} />
            <div className="gal-modal-meta">
              <p>{zoom.alt}</p>
              <p className="gal-modal-sub">
                {zoom.literal
                  ? "Belongs to one trade — offered only where it fits."
                  : "Works anywhere — this one can carry any business."}
              </p>
              <p className="gal-modal-path">
                <code>{zoom.src}</code>
                <button type="button" onClick={() => copyPath(zoom)}>
                  {copied === zoom.src ? "Copied" : "Copy path"}
                </button>
              </p>
              <p className="gal-modal-uses">Used by: {zoom.usedIn.join(", ")}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

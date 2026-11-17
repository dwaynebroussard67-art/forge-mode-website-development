import {
  ArrowRight, BookOpen, Eye, Layers, LayoutGrid, Library, Search, Sparkles, X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import TemplateBook from "../components/TemplateBook";
import { Reveal, SectionHead, Italic } from "../components/ui";
import { priceFor } from "../config/site";
import { templates } from "../data/templates";
import { departmentList, getGroup, groupList, type ResolvedGroup } from "../data/templateGroups";
import { sampleFor } from "../data/sampleBusinesses";
import { cn } from "../utils/cn";

/* ── The library ──────────────────────────────────────────────────────
 * The catalog is shelved, not listed. Departments are shelves, a
 * category is a book, and a template is a page you can open as a real
 * website. That's the shape that still works at 1,000 templates:
 * browsing stays two clicks deep no matter how many pages exist.
 *
 * Deep links: /templates?group=Barbershop&t=barber-after-hours opens the
 * book straight to that page, so a rep can text one link to a prospect. */

export default function Templates() {
  const [params, setParams] = useSearchParams();
  const [pages, setPages] = useState(() => {
    const n = Number(params.get("pages") || 3);
    return Number.isFinite(n) ? Math.min(10, Math.max(1, n)) : 3;
  });
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"shelf" | "grid">("shelf");
  const [mode, setMode] = useState<"sample" | "blank">(
    params.get("blank") === "1" ? "blank" : "sample",
  );

  const departments = useMemo(() => departmentList(), []);
  const shelf: ResolvedGroup[] = useMemo(() => groupList(), []);

  const openGroupId = params.get("group");
  const openT = params.get("t");
  const group = getGroup(openGroupId);
  const index = group
    ? Math.max(0, group.templates.findIndex((t) => t.id === openT))
    : 0;

  function openBook(g: ResolvedGroup, templateId?: string) {
    const next = new URLSearchParams(params);
    next.set("group", g.id);
    next.set("pages", String(pages));
    const i = templateId ? g.templates.findIndex((t) => t.id === templateId) : 0;
    next.set("t", g.templates[Math.max(0, i)].id);
    setParams(next, { replace: true });
  }
  function setIndex(i: number) {
    if (!group) return;
    const next = new URLSearchParams(params);
    next.set("t", group.templates[i].id);
    setParams(next, { replace: true });
  }
  function closeBook() {
    const next = new URLSearchParams(params);
    next.delete("group");
    next.delete("t");
    setParams(next, { replace: true });
  }
  useEffect(() => {
    if (group) setMode(params.get("blank") === "1" ? "blank" : "sample");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openGroupId]);

  /* ── search across the whole library ── */
  const q = query.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!q) return [];
    return templates.filter((t) =>
      [t.name, t.industry, t.vibe, t.mood, t.useCase, t.blurb, ...(t.conversion ?? []), ...(t.trust ?? [])]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [q]);

  const totalTemplates = templates.length;
  const totalGroups = shelf.length;

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead
        label="Template library"
        title={<>Pick the vibe. <Italic>We forge the rest.</Italic></>}
      >
        {totalTemplates} browsable website drafts across {totalGroups} categories. Open a category like a book,
        flip through its pages, and preview each site's real rendered HTML — clickable, one to ten pages deep.
        These are examples, not publish-ready business websites: verify every fact and replace sample content before launch. Nothing here is a screenshot.
      </SectionHead>

      {/* ── controls ── */}
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 1,000-template library: breeder, barber, boil, braids…"
              className="fm-input !pl-10"
              aria-label="Search templates"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ember"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </label>
          <div className="flex overflow-hidden rounded-full border border-line">
            <button
              onClick={() => setView("shelf")}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-2 font-display text-xs font-semibold",
                view === "shelf" ? "bg-ink text-white" : "bg-white text-muted hover:text-ember",
              )}
            >
              <Library size={13} /> Books
            </button>
            <button
              onClick={() => setView("grid")}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-2 font-display text-xs font-semibold",
                view === "grid" ? "bg-ink text-white" : "bg-white text-muted hover:text-ember",
              )}
            >
              <LayoutGrid size={13} /> Every page
            </button>
          </div>
        </div>

        <div className="w-full max-w-xs">
          <div className="flex items-center justify-between">
            <span className="mlabel flex items-center gap-2"><Layers size={13} /> Site size</span>
            <span className="font-display text-sm font-bold text-ember">
              {pages} page{pages > 1 ? "s" : ""} · ${priceFor(pages)}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={pages}
            onChange={(e) => setPages(Number(e.target.value))}
            className="mt-2 w-full"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
            <span>1</span><span>5</span><span>10</span>
          </div>
        </div>
      </div>

      {/* ── search results ── */}
      {q ? (
        <>
          <p className="mb-6 font-mono text-[11px] uppercase tracking-widest text-muted">
            {matches.length} page{matches.length === 1 ? "" : "s"} match “{query}”
          </p>
          {matches.length === 0 && (
            <div className="fm-card p-10 text-center">
              <p className="font-display text-lg font-bold">Nothing in the library matches that yet.</p>
              <p className="mt-2 text-sm text-muted">
                Tell us the business and we'll build the category — that's how every one of these started.
              </p>
              <Link to="/contact" className="btn-ember mt-5 inline-flex">
                Request a category <ArrowRight size={14} />
              </Link>
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {matches.map((t, i) => (
              <Reveal key={t.id} delay={(i % 3) * 0.05}>
                <TemplateCard
                  t={t}
                  pages={pages}
                  onOpen={() => {
                    const g = shelf.find((s) => s.id === t.industry);
                    if (g) openBook(g, t.id);
                  }}
                />
              </Reveal>
            ))}
          </div>
        </>
      ) : view === "grid" ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t, i) => (
            <Reveal key={t.id} delay={(i % 3) * 0.05}>
              <TemplateCard
                t={t}
                pages={pages}
                onOpen={() => {
                  const g = shelf.find((s) => s.id === t.industry);
                  if (g) openBook(g, t.id);
                }}
              />
            </Reveal>
          ))}
        </div>
      ) : (
        /* ── the shelves ── */
        <div className="space-y-14">
          {departments.map((dept) => (
            <section key={dept.name}>
              <div className="mb-5 flex items-end justify-between border-b border-line pb-3">
                <div>
                  <p className="mlabel ember">{dept.name}</p>
                  <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight">
                    {dept.groups.length} categor{dept.groups.length === 1 ? "y" : "ies"} ·{" "}
                    {dept.groups.reduce((n, g) => n + g.count, 0)} templates
                  </h2>
                </div>
                <BookOpen size={20} className="text-muted" />
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {dept.groups.map((g, i) => (
                  <Reveal key={g.id} delay={(i % 3) * 0.06}>
                    <GroupCover g={g} pages={pages} onOpen={() => openBook(g)} />
                  </Reveal>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* ── the book ── */}
      {group && (
        <TemplateBook
          group={group}
          index={index}
          pages={pages}
          onPages={setPages}
          onIndex={setIndex}
          onClose={closeBook}
          mode={mode}
          onMode={setMode}
        />
      )}
    </div>
  );
}

/* ── a category cover: the spine of the book ─────────────────────────── */
function GroupCover({ g, pages, onOpen }: { g: ResolvedGroup; pages: number; onOpen: () => void }) {
  return (
    <article className="fm-card group flex h-full flex-col overflow-hidden">
      <button onClick={onOpen} className="relative block h-52 w-full overflow-hidden text-left">
        <img
          src={g.cover}
          alt={g.id}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            const el = e.target as HTMLImageElement;
            if (el.parentElement) el.parentElement.style.background = "linear-gradient(135deg,#1e1e23,#c2410c)";
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/25 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white backdrop-blur">
          {g.department}
        </span>
        <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-ink">
          {g.count} page{g.count === 1 ? "" : "s"}
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <h3 className="font-display text-xl font-bold leading-tight">{g.id}</h3>
          <p className="mt-1 font-serifit text-sm italic text-white/80">{g.spine}</p>
        </div>
      </button>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex-1 text-sm leading-relaxed text-muted">{g.blurb}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {g.templates.slice(0, 4).map((t) => (
            <span
              key={t.id}
              className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-muted"
            >
              {t.name}
            </span>
          ))}
          {g.count > 4 && (
            <span className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-muted">
              +{g.count - 4} more
            </span>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
            {g.layouts} distinct layouts
          </span>
          <button onClick={onOpen} className="btn-ember !px-4 !py-2 !text-xs">
            <BookOpen size={13} /> Open the book
          </button>
        </div>
        <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-widest text-muted">
          from ${priceFor(1)} · {pages}-page preview at ${priceFor(pages)}
        </p>
      </div>
    </article>
  );
}

/* ── one page, as a card (search results and the flat grid) ──────────── */
function TemplateCard({
  t,
  pages,
  onOpen,
}: {
  t: (typeof templates)[number];
  pages: number;
  onOpen: () => void;
}) {
  return (
    <article className="fm-card group flex h-full flex-col overflow-hidden">
      <div className="relative h-48 overflow-hidden">
        <img
          src={t.image}
          alt={t.industry}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            const el = e.target as HTMLImageElement;
            if (el.parentElement) el.parentElement.style.background = "linear-gradient(135deg,#1e1e23,#c2410c)";
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-ink/80 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-ink/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white backdrop-blur">
          {t.industry}
        </span>
        {t.isNew && !t.popular && (
          <span className="absolute right-4 top-4 rounded-full bg-paper px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-ink shadow-sm">
            New
          </span>
        )}
        <span className="absolute bottom-3 left-4 font-mono text-[10px] uppercase tracking-widest text-white/80">
          {t.mood}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold">{t.name}</h3>
        {t.vibe && <p className="font-serifit mt-1 text-sm italic text-muted">{t.vibe}</p>}
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{t.blurb}</p>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <span className="font-display text-sm font-bold text-ink">
            ${priceFor(pages)}{" "}
            <span className="font-body text-xs font-normal text-muted">/ {pages} pg</span>
          </span>
          <div className="flex gap-2">
            <button onClick={onOpen} className="btn-ghost !px-3.5 !py-2 !text-xs">
              <Eye size={13} /> Open live
            </button>
            <Link to={`/builder?template=${t.id}&pages=${pages}`} className="btn-ember !px-4 !py-2 !text-xs">
              Build <ArrowRight size={13} />
            </Link>
          </div>
        </div>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-muted">
          <Sparkles size={10} className="mr-1 inline" /> preview as “{sampleFor(t)}”
        </p>
      </div>
    </article>
  );
}

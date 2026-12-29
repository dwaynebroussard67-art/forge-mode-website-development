import { Component, lazy, Suspense, useEffect, type ReactNode } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer";
import SalesAssistant from "./components/SalesAssistant";
import Nav from "./components/Nav";

const About = lazyWithRetry(() => import("./pages/About"));
const Admin = lazyWithRetry(() => import("./pages/Admin"));
const Builder = lazyWithRetry(() => import("./pages/Builder"));
const Contact = lazyWithRetry(() => import("./pages/Contact"));
const Home = lazyWithRetry(() => import("./pages/Home"));
const Headliners = lazyWithRetry(() => import("./pages/Headliners"));
const Playbook = lazyWithRetry(() => import("./pages/Playbook"));
const QuickStart = lazyWithRetry(() => import("./pages/QuickStart"));
const Portal = lazyWithRetry(() => import("./pages/Portal"));
const Pricing = lazyWithRetry(() => import("./pages/Pricing"));
const Pay = lazyWithRetry(() => import("./pages/Pay"));
const DoingNow = lazyWithRetry(() => import("./pages/DoingNow"));
const Templates = lazyWithRetry(() => import("./pages/Templates"));
const Sentinel = lazyWithRetry(() => import("./pages/Sentinel"));
const SalesIntake = lazyWithRetry(() => import("./pages/SalesIntake"));
const Start = lazyWithRetry(() => import("./pages/Start"));
const Training = lazyWithRetry(() => import("./pages/Training"));
const Queue = lazyWithRetry(() => import("./pages/Queue"));
const AddTarget = lazyWithRetry(() => import("./pages/AddTarget"));
const BuildRequest = lazyWithRetry(() => import("./pages/BuildRequest"));
const Commissions = lazyWithRetry(() => import("./pages/Commissions"));
const Careers = lazyWithRetry(() => import("./pages/Careers"));
const SalesConsole = lazyWithRetry(() => import("./pages/SalesConsole"));

/* ── Resilient lazy loading ──────────────────────────────────────────
 * When a new deploy ships, old chunk hashes disappear from the server.
 * A click that lands on a lazy route whose chunk 404s throws a
 * ChunkLoadError — React throws it up the tree and the page goes white
 * until a full reload picks up the new index.html (which has the new
 * hashes). That is exactly the "click → white → reload works" bug.
 *
 * Two layers of defense:
 *   1. Each lazy() factory retries a failed dynamic import once after
 *      a cache-busting reload of the module script, so transient
 *      network blips don't kill the page.
 *   2. A global unhandledrejection listener detects chunk-load errors
 *      and performs one supervised hard reload, which brings in the
 *      freshly-built index.html with current chunk URLs. If we already
 *      reloaded once we stop looping and show the user a manual
 *      recovery button instead.
 */

/* A stale-chunk reload is allowed at most once per window. A timestamp, not
 * a boolean flag: nothing clears it on mount, so the page that loads after
 * the reload can't re-arm the guard and loop. */
const RELOAD_KEY = "fm_chunk_reload_at";
const RELOAD_WINDOW_MS = 15_000;
function canReloadForChunk(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || "0");
    return !(last && Date.now() - last < RELOAD_WINDOW_MS);
  } catch {
    // Storage unavailable: we can't prove a reload won't loop, so don't reload.
    return false;
  }
}
function markReloadForChunk() {
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}
function clearReloadMark() {
  try {
    sessionStorage.removeItem(RELOAD_KEY);
  } catch {
    /* ignore */
  }
}

function lazyWithRetry<T extends { default: React.ComponentType<unknown> }>(
  factory: () => Promise<T>,
): React.LazyExoticComponent<T["default"]> {
  // The retry flag is cleared only by the error boundary's manual Reload, never
  // automatically. Clearing it on success (or on route mount, the old ScrollTop
  // behaviour) let a persistently missing chunk reload the page on every load
  // and on every hover prefetch (C1). Now: at most one automatic reload per tab.
  return lazy(() =>
    factory().catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      // Specific chunk-load signatures only — avoid false-positive reloads
      // from unrelated import or network errors.
      const isChunkError =
        /Loading chunk \d+ failed/i.test(message) ||
        /Failed to fetch dynamically imported module/i.test(message) ||
        /ChunkLoadError/i.test(message) ||
        /Importing a module script failed/i.test(message);
      if (isChunkError && canReloadForChunk()) {
        markReloadForChunk();
        // Cache-bust all module scripts by reloading once. The new HTML
        // ships fresh chunk URLs so the next navigation works.
        window.location.reload();
        // Return a never-resolving promise so Suspense shows the fallback
        // until the reload tears the page down.
        return new Promise<T>(() => {});
      }
      throw err;
    }),
  );
}

/* Prefetch helpers — when the user hovers/touches a nav link to a lazy
 * page, kick off its dynamic import so the chunk is already in the
 * module cache by the time the click lands. This turns the lazy
 * fallback from noticeable to invisible. */
const prefetchKeepTheLightsOn = () => import("./pages/KeepTheLightsOn");
const prefetchSponsors = () => import("./pages/Sponsors");
const prefetchOutreach = () => import("./pages/Outreach");
const prefetchGallery = () => import("./pages/Gallery");

const KeepTheLightsOn = lazyWithRetry(prefetchKeepTheLightsOn);
const Sponsors = lazyWithRetry(prefetchSponsors);
const Outreach = lazyWithRetry(prefetchOutreach);
const Gallery = lazyWithRetry(prefetchGallery);

const lazyPrefetch: Record<string, () => Promise<unknown>> = {
  "/keep-the-lights-on": prefetchKeepTheLightsOn,
  "/sponsors": prefetchSponsors,
  "/outreach": prefetchOutreach,
  "/gallery": prefetchGallery,
};

function prefetchLazyRoute(path: string) {
  const fn = lazyPrefetch[path];
  // A failed prefetch must not surface as an unhandled rejection: that would
  // be read as a chunk error and reload the page on hover.
  if (fn) fn().catch(() => undefined);
}

/* Catch chunk errors that escape lazy() (e.g. the first retry already
 * fired, or a non-lazy dynamic import fails). One supervised reload,
 * then bail to the error UI if we still can't recover. Also warms
 * the lazy-route chunks when the user hovers or touches a link
 * pointing at them so clicks never wait on a network round trip. */
function useChunkGuards() {
  useEffect(() => {
    function onRejection(event: PromiseRejectionEvent) {
      const reason = event.reason;
      const message = reason instanceof Error ? reason.message : String(reason ?? "");
      // Specific chunk-load signatures only.
      const isChunkError =
        /Loading chunk \d+ failed/i.test(message) ||
        /Failed to fetch dynamically imported module/i.test(message) ||
        /ChunkLoadError/i.test(message);
      if (!isChunkError) return;
      // Already reloaded once this tab: leave the error to the boundary.
      // Do not clear the flag here, or the next failure reloads again.
      if (!canReloadForChunk()) return;
      event.preventDefault();
      markReloadForChunk();
      window.location.reload();
    }
    function onError(event: ErrorEvent) {
      const message = event.message || "";
      if (
        (/Loading chunk \d+ failed/i.test(message) ||
          /Failed to fetch dynamically imported module/i.test(message) ||
          /ChunkLoadError/i.test(message)) &&
        canReloadForChunk()
      ) {
        markReloadForChunk();
        window.location.reload();
      }
    }
    function prefetchFromTarget(target: EventTarget | null) {
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("http") || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      try {
        const resolved = new URL(href, window.location.origin);
        // Only prefetch same-origin internal routes — never external or
        // unexpected paths. This also prevents prefetching on crafted hrefs.
        if (resolved.origin !== window.location.origin) return;
        /* One helper owns the "never let a failed prefetch look like a chunk
         * error" rule, so hover-prefetch and any future caller agree. */
        prefetchLazyRoute(resolved.pathname);
      } catch {
        /* ignore */
      }
    }
    function onPointerOver(event: PointerEvent) {
      prefetchFromTarget(event.target);
    }
    function onFocusIn(event: FocusEvent) {
      prefetchFromTarget(event.target);
    }
    function onTouchStart(event: TouchEvent) {
      prefetchFromTarget(event.target);
    }
    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener("error", onError);
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    return () => {
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("error", onError);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("touchstart", onTouchStart);
    };
  }, []);
}

/* ── Error boundary ──────────────────────────────────────────────────
 * The previous boundary only wrapped <Routes>. Any render error thrown
 * from <Nav /> or <Footer /> (for example while reading the session
 * role from localStorage on every route change) would unmount the
 * whole React tree with nothing in its place — pure white.
 *
 * This boundary wraps the entire app shell, resets on route change,
 * and offers Try again / Back home / Hard reload buttons.
 */
class AppErrorBoundary extends Component<
  { children: ReactNode; pathname?: string },
  { err: Error | null; info?: string }
> {
  state: { err: Error | null; info?: string } = { err: null };

  static getDerivedStateFromError(err: Error) {
    return { err };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    this.setState({ info: info.componentStack ?? undefined });
    // eslint-disable-next-line no-console
    console.error("App render error:", error, info);
  }

  componentDidUpdate(prevProps: { pathname?: string }) {
    // Reset automatically when the user navigates to a new route so a
    // broken page doesn't strand them forever.
    if (this.state.err && prevProps.pathname !== this.props.pathname) {
      this.setState({ err: null, info: undefined });
    }
  }

  render() {
    if (this.state.err) {
      // Sanitize error message before rendering — strip any HTML tags and
      // truncate to a safe length. React escapes by default but we defend
      // in depth against crafted error messages from untrusted sources.
      const raw = this.state.err.message || "Something broke while drawing this page.";
      const msg = raw.replace(/<[^>]*>/g, "").slice(0, 500);
      return (
        <div className="grid min-h-screen place-items-center bg-paper px-5 py-24 text-ink">
          <div className="mx-auto max-w-lg text-center">
            <p className="mlabel ember">Something snagged</p>
            <h1 className="font-display mt-3 text-2xl font-extrabold">
              That screen hit a snag.
            </h1>
            <p className="mt-2 text-sm text-muted">{msg}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                className="btn-ember"
                onClick={() => {
                  // A deliberate reload is always allowed.
                  clearReloadMark();
                  window.location.reload();
                }}
              >
                Reload the page
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => this.setState({ err: null, info: undefined })}
              >
                Try again
              </button>
              <Link
                to="/"
                className="btn-ghost"
                onClick={() => this.setState({ err: null, info: undefined })}
              >
                Back home
              </Link>
            </div>
            <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-muted">
              If this keeps happening, let us know at {SITE_LABEL.email}.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/* The contact label is small; re-importing the whole config module from
 * the boundary would be fine but duplicating here keeps the boundary
 * leaf-level and import-free in case the config itself ever throws. */
const SITE_LABEL = { email: "ForgeModeIncorporated@gmail.com" };

/* ── Scroll to top on route change ────────────────────────────────── */
function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/* ── Lazy fallbacks ───────────────────────────────────────────────── */
function LazyFallback({ label }: { label: string }) {
  return (
    <p
      className="mx-auto max-w-lg px-5 py-32 text-center text-sm text-muted"
      role="status"
      aria-live="polite"
    >
      Loading {label}…
    </p>
  );
}

/* Unknown URLs say so — silently rendering the home page makes a
 * broken link look like a dead button instead of a missing page. */
function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="mx-auto max-w-xl px-5 py-40 text-center">
      <p className="mlabel ember">404 — nothing forged here</p>
      <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight">
        That address isn’t part of the site.
      </h1>
      <p className="mt-3 text-sm text-muted">
        We looked for <code className="font-mono text-ink">{pathname}</code> and it isn’t in the
        shop. Here’s the way back in:
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-ember">
          Home
        </Link>
        <Link to="/start" className="btn-ghost">
          Guided start
        </Link>
        <Link to="/templates" className="btn-ghost">
          Templates
        </Link>
        <Link to="/builder" className="btn-ghost">
          Build a site
        </Link>
        <Link to="/sentinel" className="btn-ghost">
          Sentinel
        </Link>
      </div>
    </div>
  );
}

function Shell() {
  useChunkGuards();
  const { pathname } = useLocation();

  return (
    <AppErrorBoundary pathname={pathname}>
      <div className="flex min-h-screen flex-col bg-paper text-ink">
        <Nav />
        <main id="main" className="flex-1" role="main">
          <Suspense fallback={<LazyFallback label="the page" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/start" element={<Start />} />
            <Route path="/quickstart" element={<QuickStart />} />
            <Route path="/build" element={<QuickStart />} />
            <Route path="/fast" element={<QuickStart />} />
            <Route path="/headliners" element={<Headliners />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/builder" element={<Builder />} />
            <Route path="/sentinel" element={<Sentinel />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/pay" element={<Pay />} />
            {/* "See what we're doing now" — the monthly-tier reference page.
                /tiers is the same page under the name buyers use for it. */}
            <Route path="/doing-now" element={<DoingNow />} />
            <Route path="/tiers" element={<DoingNow />} />
            <Route path="/portal" element={<Portal />} />
            <Route path="/account" element={<Portal />} />
            <Route path="/order" element={<Portal />} />
            <Route path="/about" element={<About />} />
            <Route path="/careers" element={<Careers />} />
            <Route path="/contact" element={<Contact />} />
            <Route
              path="/keep-the-lights-on"
              element={
                <Suspense fallback={<LazyFallback label="the campaign preview" />}>
                  <KeepTheLightsOn />
                </Suspense>
              }
            />
            <Route
              path="/sponsors"
              element={
                <Suspense fallback={<LazyFallback label="the letter" />}>
                  <Sponsors />
                </Suspense>
              }
            />
            <Route
              path="/gallery"
              element={
                <Suspense fallback={<LazyFallback label="the picture library" />}>
                  <Gallery />
                </Suspense>
              }
            />
            <Route
              path="/outreach"
              element={
                <Suspense fallback={<LazyFallback label="outreach" />}>
                  <Outreach />
                </Suspense>
              }
            />
            <Route path="/playbook" element={<Playbook />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/intake" element={<SalesIntake />} />
            <Route path="/sales" element={<SalesIntake />} />
            <Route path="/training" element={<Training />} />
            <Route path="/queue" element={<Queue />} />
            <Route path="/queue/add-target" element={<AddTarget />} />
            <Route path="/build-request" element={<BuildRequest />} />
            <Route path="/commissions" element={<Commissions />} />
            <Route path="/join" element={<SalesIntake />} />
            <Route path="/onboard" element={<SalesIntake />} />
            <Route path="/console" element={<SalesConsole />} />
            <Route path="/sales-console" element={<SalesConsole />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </main>
        <Footer />
        <SalesAssistant />
      </div>
    </AppErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollTop />
      <Shell />
    </BrowserRouter>
  );
}

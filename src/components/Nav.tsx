import { ChevronDown, Menu, X, Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { SITE } from "../config/site";
import { tierOf } from "../lib/portal";
import { cn } from "../utils/cn";

const links = [
  { to: "/", label: "Home" },
  { to: "/quickstart", label: "Fast start" },
  { to: "/templates", label: "Templates" },
  { to: "/headliners", label: "Headliners" },
  { to: "/gallery", label: "Gallery" },
  { to: "/sentinel", label: "Sentinel" },
  { to: "/pricing", label: "Pricing" },
  // Pay and Playbook were dropped from the nav without being listed in PR #34.
  // Restored; remove them here if that removal was intended.
  { to: "/pay", label: "Pay" },
  { to: "/about", label: "About" },
  { to: "/playbook", label: "Playbook" },
  { to: "/careers", label: "Hiring" },
];

/* The bar cannot hold eleven links plus the actions without squeezing them
 * into two- and three-line slivers (it did exactly that at 1440px). The
 * five below move into a "More" menu one click away; every one of them is
 * still listed in the mobile menu and in the footer. Nothing is deleted. */
const MORE_LINKS = new Set(["/headliners", "/gallery", "/pay", "/about", "/playbook"]);
const barLinks = links.filter((l) => !MORE_LINKS.has(l.to));
const moreLinks = links.filter((l) => MORE_LINKS.has(l.to));

/* Portal links by tier (dossier §7) — trainees see training, reps and
 * admins see the working routes. Rendered only when signed in.        */
function portalLinks(role: string | null): { to: string; label: string }[] {
  const tier = tierOf(role);
  if (tier <= 0) return [];
  const out = [{ to: "/training", label: "Training" }];
  if (tier >= 2) {
    out.push({ to: "/console", label: "Console" }, { to: "/queue", label: "Queue" }, { to: "/build-request", label: "Build request" }, { to: "/commissions", label: "Commissions" });
  }
  return out;
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const dark = pathname === "/";

  // re-read the session role on navigation so tier changes show up without a hard reload
  const [role, setRole] = useState<string | null>(null);
  useEffect(() => {
    setRole(localStorage.getItem("fm_role"));
  }, [pathname, open]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on);
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMore(false);
  }, [pathname]);

  // the "More" menu closes on an outside click or Escape, like any menu
  useEffect(() => {
    if (!more) return;
    const onDown = (e: PointerEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMore(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMore(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [more]);
  const portal = portalLinks(role);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled || open
          ? dark
            ? "bg-ink/90 backdrop-blur-xl border-b border-line-dark"
            : "bg-paper/90 backdrop-blur-xl border-b border-line"
          : "bg-transparent"
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ember focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-4 md:px-8">
        <Link to="/" className={cn("flex shrink-0 items-center gap-2.5 whitespace-nowrap", dark ? "text-white" : "text-ink")}>
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink text-ember font-display font-extrabold text-lg border border-line-dark">
            F
          </span>
          <span className="font-display text-lg font-bold tracking-tight">
            FORGE<span className="text-ember">MODE</span>
          </span>
        </Link>

        <nav
          aria-label="Main"
          className={cn("mx-auto hidden items-center gap-4 xl:flex 2xl:gap-5", dark ? "text-white/80" : "text-ink/80")}
        >
          {barLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cn(
                  "whitespace-nowrap font-display text-[13px] font-medium transition-colors hover:text-ember",
                  isActive && "text-ember"
                )
              }
            >
              {l.label}
            </NavLink>
          ))}

          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMore((v) => !v)}
              aria-expanded={more}
              aria-haspopup="true"
              aria-controls="nav-more"
              className={cn(
                "flex items-center gap-1 whitespace-nowrap font-display text-[13px] font-medium transition-colors hover:text-ember",
                more || moreLinks.some((l) => l.to === pathname) ? "text-ember" : ""
              )}
            >
              More
              <ChevronDown size={13} className={cn("transition-transform", more && "rotate-180")} />
            </button>
            {more && (
              <div
                id="nav-more"
                className={cn(
                  "absolute left-1/2 top-full z-50 mt-3 w-52 -translate-x-1/2 rounded-xl border p-1.5 shadow-2xl",
                  dark ? "border-line-dark bg-ink/95 backdrop-blur-xl" : "border-line bg-paper"
                )}
              >
                {moreLinks.map((l) => (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    className={({ isActive }) =>
                      cn(
                        "block whitespace-nowrap rounded-lg px-3 py-2 font-display text-[13px] font-medium transition-colors hover:bg-ember/10 hover:text-ember",
                        dark ? "text-white/80" : "text-ink/80",
                        isActive && "text-ember"
                      )
                    }
                  >
                    {l.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="hidden shrink-0 items-center gap-3 xl:flex 2xl:gap-4">
          {portal.length > 0 && (
            <span className={cn("flex items-center gap-4 border-l pl-4", dark ? "border-line-dark" : "border-line")}>
              {portal.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    cn(
                      "whitespace-nowrap font-mono text-[11px] uppercase tracking-widest transition-colors hover:text-ember",
                      dark ? "text-white/80" : "text-muted",
                      isActive && "text-ember"
                    )
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </span>
          )}
          <a href={SITE.contactHref} title={`Email ${SITE.email}`} className={cn("flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-xs tracking-wider", dark ? "text-white/70 hover:text-ember" : "text-muted hover:text-ember")}>
            <Mail size={14} /> Email us
          </a>
          <Link to="/admin" className={cn("whitespace-nowrap font-mono text-[11px] uppercase tracking-widest", dark ? "text-white/80 hover:text-ember" : "text-muted hover:text-ember")}>
            Staff
          </Link>
          <Link to="/quickstart" className="btn-ember shrink-0 whitespace-nowrap !py-2.5">
            Start a build
          </Link>
        </div>

        <button
          className={cn("ml-auto shrink-0 p-1 xl:hidden", dark ? "text-white" : "text-ink")}
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className={cn("border-t px-5 py-6 space-y-4 xl:hidden", dark ? "bg-ink/95 border-line-dark text-white" : "bg-paper/95 border-line text-ink")}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="block font-display text-lg font-semibold hover:text-ember">
              {l.label}
            </NavLink>
          ))}
          {portal.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-line/40 pt-3">
              {portal.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    cn(
                      "rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-widest",
                      isActive ? "border-ember text-ember" : "border-line text-muted"
                    )
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </div>
          )}
          <Link to="/quickstart" className="btn-ember w-full justify-center">
            Start a build — under 2 minutes
          </Link>
          <Link to="/admin" className="block text-center font-mono text-[11px] uppercase tracking-widest text-muted-dark hover:text-ember">
            Staff sign in
          </Link>
          <a href={SITE.contactHref} title={`Email ${SITE.email}`} className="block break-all font-mono text-xs text-muted-dark">
            {SITE.email} — email us
          </a>
        </div>
      )}
    </header>
  );
}

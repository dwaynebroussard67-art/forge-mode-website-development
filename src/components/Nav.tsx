import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { SITE } from "../config/site";
import { tierOf } from "../lib/portal";
import { cn } from "../utils/cn";

/* The bar stays short enough to fit on one line: six words a visitor
   needs, including "Doing now" — the monthly-tier bench page. Everything
   else is one tap away in the menu (and the footer) — reachable, but not
   crowding the top of the screen. */
const links = [
  { to: "/templates", label: "Templates" },
  { to: "/pricing", label: "Pricing" },
  { to: "/sentinel", label: "Sentinel" },
  { to: "/doing-now", label: "Doing now" },
  { to: "/careers", label: "Hiring" },
  { to: "/about", label: "About" },
];

const moreLinks = [
  { to: "/doing-now", label: "See what we're doing now" },
  { to: "/headliners", label: "Headliners" },
  { to: "/gallery", label: "Gallery" },
  { to: "/playbook", label: "Playbook" },
  { to: "/pay", label: "Pay" },
];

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
  const [scrolled, setScrolled] = useState(false);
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

  useEffect(() => setOpen(false), [pathname]);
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
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
        <Link to="/" className={cn("flex items-center gap-2.5", dark ? "text-white" : "text-ink")}>
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink text-ember font-display font-extrabold text-lg border border-line-dark">
            F
          </span>
          <span className="font-display text-lg font-bold tracking-tight">
            FORGE<span className="text-ember">MODE</span>
          </span>
        </Link>

        <nav className={cn("hidden items-center gap-7 lg:flex", dark ? "text-white/80" : "text-ink/80")}>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cn(
                  "font-display text-sm font-medium transition-colors hover:text-ember",
                  isActive && "text-ember"
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          {portal.length > 0 && (
            <span className={cn("flex items-center gap-4 border-l pl-4", dark ? "border-line-dark" : "border-line")}>
              {portal.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) =>
                    cn(
                      "font-mono text-[11px] uppercase tracking-widest transition-colors hover:text-ember",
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
          <Link to="/admin" className={cn("font-mono text-[11px] uppercase tracking-widest", dark ? "text-white/80 hover:text-ember" : "text-muted hover:text-ember")}>
            Staff
          </Link>
          <Link to="/quickstart" className="btn-ember !py-2.5">
            Start a build
          </Link>
        </div>

        <button
          className={cn("lg:hidden", dark ? "text-white" : "text-ink")}
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className={cn("lg:hidden border-t px-5 py-6 space-y-4", dark ? "bg-ink/95 border-line-dark text-white" : "bg-paper/95 border-line text-ink")}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="block font-display text-lg font-semibold hover:text-ember">
              {l.label}
            </NavLink>
          ))}
          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line/40 pt-3">
            {moreLinks.map((l) => (
              <NavLink key={l.to} to={l.to} className="font-mono text-[11px] uppercase tracking-widest text-muted hover:text-ember">
                {l.label}
              </NavLink>
            ))}
          </div>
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

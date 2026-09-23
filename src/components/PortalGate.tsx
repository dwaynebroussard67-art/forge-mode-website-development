import { KeyRound, Loader2, Lock, ShieldAlert } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { SITE } from "../config/site";
import { isAuthed, login, logout, sessionRole, validateSession } from "../lib/store";
import { portalMe, tierOf, type PortalUser } from "../lib/portal";
import { MLabel } from "./ui";

/* The door every gated portal route sits behind (dossier §7). The
 * server enforces the real rules on every endpoint — this gate is the
 * UX layer: login form when signed out, a plain "not yours yet" screen
 * when the tier doesn't clear, and the page when it does.            */

type GateState =
  | { status: "loading" }
  | { status: "login"; error?: string; busy?: boolean }
  | { status: "denied"; user: PortalUser }
  | { status: "open"; user: PortalUser };

export default function PortalGate({
  minTier,
  area,
  children,
}: {
  /** 1 = trainee, 2 = rep, 3 = admin (dossier §2) */
  minTier: number;
  /** what this area is called, for the login + denied copy */
  area: string;
  children: (user: PortalUser, refresh: () => void) => ReactNode;
}) {
  const [state, setState] = useState<GateState>({ status: "loading" });
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");

  async function load() {
    setState({ status: "loading" });
    if (!isAuthed()) {
      setState({ status: "login" });
      return;
    }
    const alive = await validateSession();
    if (!alive) {
      setState({ status: "login" });
      return;
    }
    const me = await portalMe();
    if (me) {
      if (tierOf(me.role) < minTier) setState({ status: "denied", user: me });
      else setState({ status: "open", user: me });
      return;
    }
    // server unreachable — trust the cached role so the page can show its own offline state
    const role = sessionRole();
    const fallback: PortalUser = {
      user: "", name: "Staff", role: role as PortalUser["role"], email: "",
      createdAt: null, approvedAt: null, trainingCompletedAt: null, callScheduledAt: null,
      callNote: "", promotedToRepAt: null, notApprovedAt: null, applicationCode: null,
    };
    setState(tierOf(role) >= minTier ? { status: "open", user: fallback } : { status: "denied", user: fallback });
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function doLogin(e: FormEvent) {
    e.preventDefault();
    setState({ status: "login", busy: true });
    try {
      const r = await login(user, pass);
      if (r.ok) {
        setPass("");
        await load();
      } else {
        setState({ status: "login", error: r.error || "Nope." });
      }
    } catch {
      setState({ status: "login", error: "Couldn't reach the server — is it running?" });
    }
  }

  if (state.status === "loading") {
    return (
      <div className="grid min-h-[70vh] place-items-center px-5 pt-32 pb-24">
        <p className="mlabel flex items-center gap-2">
          <Loader2 size={14} className="animate-spin text-ember" /> Checking your key…
        </p>
      </div>
    );
  }

  if (state.status === "login") {
    return (
      <div className="grid min-h-[70vh] place-items-center px-5 pt-32 pb-24">
        <form onSubmit={doLogin} className="fm-card w-full max-w-sm bg-white p-8">
          <MLabel ember>Portal — {area}</MLabel>
          <h1 className="font-display mt-3 text-2xl font-extrabold">Your key, please.</h1>
          <p className="mt-1 text-sm text-muted">
            The account D cut for you when your application was approved. Activity logs to your name.
          </p>
          <label className="mt-6 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Username</span>
            <input className="fm-input" value={user} onChange={(e) => setUser(e.target.value)} autoFocus autoComplete="username" required />
          </label>
          <label className="mt-4 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Password</span>
            <input type="password" className="fm-input" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required />
          </label>
          {state.error && <p className="mt-3 text-sm text-red-600">{state.error}</p>}
          <button type="submit" disabled={state.busy} className="btn-ember mt-6 w-full justify-center">
            <KeyRound size={15} /> {state.busy ? "Checking…" : "Unlock"}
          </button>
          <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-widest text-muted">
            demo: owner / start-tonight · trainee / first-week · rep / close-tonight
          </p>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted">
            Applied but not approved yet? No login exists until D approves you — your application stamp still opens the{" "}
            <Link to="/intake" className="underline decoration-ember underline-offset-2 hover:text-ember">public training download</Link>.
          </p>
        </form>
      </div>
    );
  }

  if (state.status === "denied") {
    return (
      <div className="mx-auto max-w-lg px-5 pt-40 pb-24 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-paper-2 text-muted">
          <Lock size={20} />
        </span>
        <MLabel ember>Not yet</MLabel>
        <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight">
          This door opens at the next tier.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {area} isn't part of your key yet
          {state.user.role === "trainee" ? " — training comes first. Finish your modules and the rest unlocks with D's approval on your end-of-training call" : ""}.
          Nothing is wrong with your account; it's just not yours to open today.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/training" className="btn-ember">Go to training</Link>
          <button
            type="button"
            onClick={() => { logout(); void load(); }}
            className="btn-ghost"
          >
            Sign out
          </button>
        </div>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-muted">
          Questions? {SITE.phone} — somebody answers.
        </p>
      </div>
    );
  }

  return (
    <>
      {state.user.role === "trainee" && (
        <div className="mx-auto mt-24 max-w-7xl px-5 md:px-8">
          <div className="flex items-start gap-2.5 rounded-xl border border-ember/30 bg-ember/5 px-4 py-3 text-sm">
            <ShieldAlert size={16} className="mt-0.5 shrink-0 text-ember" />
            <span className="text-ink/80">
              <strong className="text-ink">Trainee key.</strong> The queue, build requests and commissions open once you finish training and D approves you on the call.
            </span>
          </div>
        </div>
      )}
      {children(state.user, load)}
    </>
  );
}

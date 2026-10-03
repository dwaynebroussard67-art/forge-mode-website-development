import { Download, KeyRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Markdown from "../components/Markdown";
import { MLabel } from "../components/ui";
import { downloadText } from "../lib/exporter";
import { login, requiresPasswordChange, sessionRole, validateSession } from "../lib/store";
import md from "../../docs/ASSISTANT_PLAYBOOK.md?raw";

export default function Playbook() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState(false);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const ok = await validateSession();
      if (!alive) return;
      if (ok && requiresPasswordChange()) {
        navigate(sessionRole() === "owner" || sessionRole() === "staff" ? "/admin" : "/training", { replace: true });
        return;
      }
      setAuthed(ok);
    })();
    return () => {
      alive = false;
    };
  }, [navigate]);

  async function doLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await login(user, pass);
      if (r.ok && r.mustChangePassword) {
        navigate(r.role === "owner" || r.role === "staff" ? "/admin" : "/training", { replace: true });
      } else if (r.ok) setAuthed(true);
      else setErr(r.error || "Nope.");
    } catch {
      setErr("Couldn't reach the staff server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!authed) {
    return (
      <div className="grid min-h-[70vh] place-items-center px-5 pt-32 pb-24">
        <form onSubmit={doLogin} className="fm-card w-full max-w-sm bg-white p-8">
          <MLabel ember>Staff only</MLabel>
          <h1 className="font-display mt-3 text-2xl font-extrabold">Clock in to read the playbook.</h1>
          <p className="mt-1 text-sm text-muted">Use your owner-issued account. Forgotten password? Ask the owner for a reset; no reset email is configured.</p>
          <label className="mt-6 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Username</span>
            <input className="fm-input" value={user} onChange={(e) => setUser(e.target.value)} autoFocus autoComplete="username" required />
          </label>
          <label className="mt-4 block">
            <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Password</span>
            <input type="password" className="fm-input" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required />
          </label>
          {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
          <button type="submit" disabled={busy} className="btn-ember mt-6 w-full justify-center">
            <KeyRound size={15} /> {busy ? "Checking…" : "Enter"}
          </button>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted">Usernames are case-insensitive. Temporary credentials must be changed before using the portal.</p>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-32 md:pt-40">
      <MLabel>Staff only — internal</MLabel>
      <div className="mt-4 flex items-start justify-between gap-6">
        <p className="text-sm text-muted">
          How we research, build and close. New hire? This is your first week's reading.
        </p>
        <button onClick={() => downloadText("FORGE-MODE-PLAYBOOK.md", md, "text/markdown")} className="btn-ghost shrink-0 !py-2 !text-xs">
          <Download size={13} /> .md
        </button>
      </div>
      <hr className="mb-8 mt-6 border-line" />
      <Markdown source={md} />
    </div>
  );
}

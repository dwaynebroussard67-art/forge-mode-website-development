import { Check, KeyRound, Loader2, Plus, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { copyTextToClipboard, listApplications } from "../../lib/store";
import {
  createAccount, listTeam, setRepW9, setRole, tierOf,
  type CreateAccountInput, type PortalUser, type Role,
} from "../../lib/portal";
import type { ApplicationRecord } from "../../lib/types";
import { cn } from "../../utils/cn";

/* Team tab — the key system (dossier §2). D reviews stamped
 * applications by hand, cuts a Trainee key per approval, and can issue
 * keys of any tier later. Credentials are shown ONCE for D to text or
 * email himself — no email service is wired into the server.          */

const ROLE_LABEL: Record<string, string> = {
  trainee: "Trainee",
  rep: "Rep",
  owner: "Admin",
  staff: "Admin (staff)",
};

function genPassword(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function suggestUsername(name: string, email: string): string {
  const base = (name || email).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).slice(0, 2).join(".") || "trainee";
  return base.slice(0, 24);
}

export default function TeamTab() {
  const [team, setTeam] = useState<PortalUser[]>([]);
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // the create-key form — one at a time, prefilled when coming from an application
  const [form, setForm] = useState<CreateAccountInput | null>(null);
  const [sourceApp, setSourceApp] = useState<ApplicationRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [copiedFor, setCopiedFor] = useState("");
  const [credentials, setCredentials] = useState<{ user: string; pass: string } | null>(null);

  async function refresh() {
    setLoading(true);
    setErr("");
    try {
      const [t, a] = await Promise.all([listTeam(), listApplications()]);
      setTeam(t);
      setApps(Array.isArray(a) ? a : []);
    } catch (e) {
      setErr(e instanceof Error && e.message === "unauthorized" ? "Owner session expired — clock in again." : "Couldn't reach the server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const pendingApps = useMemo(
    () => apps.filter((a) => a.status !== "onboarded" && a.status !== "rejected"),
    [apps]
  );

  function openCreate(app?: ApplicationRecord) {
    setCredentials(null);
    setFormErr("");
    setSourceApp(app || null);
    setForm({
      user: suggestUsername(app?.name || "", app?.email || ""),
      name: app?.name || "",
      role: "trainee",
      email: app?.email || "",
      pass: genPassword(),
      applicationCode: app?.code,
    });
  }

  async function submitCreate() {
    if (!form || busy) return;
    setBusy(true);
    setFormErr("");
    try {
      const r = await createAccount(form);
      if (!r.ok || !r.credentials) {
        const messages: Record<string, string> = {
          "username-3-plus-chars": "Username needs at least 3 characters.",
          "name-required": "Add the person's name.",
          "password-must-be-12-to-256-chars": "Password needs 12–256 characters.",
          "password-12-plus-chars": "Password needs at least 12 characters.",
          "username-taken": "That username is already on the ring — pick another.",
        };
        setFormErr(messages[r.error || ""] || "The server didn't accept that. Try again.");
        return;
      }
      setCredentials(r.credentials);
      setForm(null);
      setSourceApp(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function toggleW9(user: string, onFile: boolean) {
    const r = await setRepW9(user, onFile);
    if (!r.ok) setErr(r.error || "Couldn't record the W-9 flag.");
    await refresh();
  }

  async function changeRole(user: string, role: Role) {
    const r = await setRole(user, role);
    if (!r.ok) setErr(r.error || "Couldn't change that key's tier.");
    await refresh();
  }

  return (
    <div className="mt-8 space-y-10">
      {/* ── approve an applicant → cut a trainee key ── */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mlabel ember">Approve by hand</p>
            <h2 className="font-display text-xl font-bold">Applications waiting on you</h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
              Every forge-mode-jobs submit mints a stamp. No account exists for anyone you don't approve —
              reviewing one and cutting its Trainee key is the same single action here.
            </p>
          </div>
          <button onClick={() => void refresh()} className="btn-ghost !py-2 !text-xs">
            <RefreshCw size={12} /> Refresh
          </button>
        </div>

        <div className="fm-card mt-4 overflow-x-auto">
          <table className="fm-table w-full min-w-[720px]">
            <thead>
              <tr><th>Stamp</th><th>Applicant</th><th>Contact</th><th>Applied</th><th>Training grabbed</th><th></th></tr>
            </thead>
            <tbody>
              {pendingApps.map((a) => (
                <tr key={a.id || a.code}>
                  <td className="font-mono text-xs font-bold text-ember">{a.code}</td>
                  <td>
                    <span className="font-display font-bold">{a.name}</span>
                    {a.why && <p className="mt-0.5 max-w-[280px] truncate text-[11px] text-muted" title={a.why}>{a.why}</p>}
                  </td>
                  <td className="text-xs">{a.email}{a.phone ? <span className="block text-muted">{a.phone}</span> : null}</td>
                  <td className="text-xs text-muted">{new Date(a.createdAt).toLocaleDateString()}</td>
                  <td className="text-xs">{a.trainingAccessedAt ? <span className="text-go">yes · {a.trainingAccessCount || 1}×</span> : <span className="text-muted">—</span>}</td>
                  <td className="!text-right">
                    <button onClick={() => openCreate(a)} className="btn-ember !px-3 !py-1.5 !text-[11px]">
                      <UserPlus size={12} /> Approve → cut Trainee key
                    </button>
                  </td>
                </tr>
              ))}
              {pendingApps.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-muted">No applications waiting. New ones land here from the jobs site.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── the create-key form (also for keys cut by hand) ── */}
      {form && (
        <section className="fm-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="mlabel">{sourceApp ? `Approving ${sourceApp.name}` : "Cut a key by hand"}</p>
              <h3 className="font-display mt-1 text-lg font-bold">
                {sourceApp ? "Create the Trainee account" : "Create an account"}
              </h3>
              {sourceApp && (
                <p className="mt-1 text-xs text-muted">
                  Links stamp <code className="font-mono text-ember">{sourceApp.code}</code> — the application flips to
                  onboarded and the portal opens for them at their next login.
                </p>
              )}
            </div>
            <button onClick={() => { setForm(null); setSourceApp(null); }} className="btn-ghost !py-2 !text-xs">Cancel</button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Username (their login)</span>
              <input className="fm-input font-mono" value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value.toLowerCase() })} />
            </label>
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Their name</span>
              <input className="fm-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Email (for your records)</span>
              <input className="fm-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <div>
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Tier this key opens</span>
              <div className="flex flex-wrap gap-2">
                {(["trainee", "rep", "owner"] as Role[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setForm({ ...form, role: r })}
                    className={cn(
                      "rounded-full border px-4 py-2 font-display text-xs font-bold transition-all",
                      form.role === r ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-ink"
                    )}
                  >
                    {ROLE_LABEL[r]}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Password</span>
              <div className="flex gap-2">
                <input className="fm-input font-mono" value={form.pass} onChange={(e) => setForm({ ...form, pass: e.target.value })} />
                <button type="button" onClick={() => setForm({ ...form, pass: genPassword() })} className="btn-ghost shrink-0 !py-2 !text-xs">Reroll</button>
              </div>
            </label>
            <p className="self-end text-xs leading-relaxed text-muted">
              The temporary password is shown once after account creation — send it through a separate private channel.
              The user must choose a private password at first sign-in before any portal features unlock.
            </p>
          </div>

          {formErr && <p className="mt-3 text-sm text-red-600">{formErr}</p>}
          <button onClick={() => void submitCreate()} disabled={busy} className="btn-ember mt-5 !py-2.5 !text-xs disabled:opacity-60">
            {busy ? <><Loader2 size={14} className="animate-spin" /> Cutting…</> : <><KeyRound size={14} /> Cut this key</>}
          </button>
        </section>
      )}

      {/* ── credentials, shown once ── */}
      {credentials && (
        <section className="rounded-2xl border-2 border-go/50 bg-go/5 p-6">
          <p className="mlabel flex items-center gap-2 !text-go"><ShieldCheck size={14} /> Key cut — send these now</p>
          <h3 className="font-display mt-2 text-lg font-bold">Copy before you close this — shown once.</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-go/40 bg-white p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Username</p>
              <p className="mt-1 font-mono text-lg font-bold">{credentials.user}</p>
            </div>
            <div className="rounded-xl border border-go/40 bg-white p-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Password</p>
              <p className="mt-1 font-mono text-lg font-bold">{credentials.pass}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const text = `Forge Mode portal — your account.\n\nSign in: ${window.location.origin}/training\nUsername: ${credentials.user}\nTemporary password: ${credentials.pass}\n\nChoose a private password at first sign-in. Follow the training portal steps for your next actions.`;
              if (await copyTextToClipboard(text)) setCopiedFor(`${credentials.user}:${credentials.pass}`);
            }}
            className="btn-ember mt-4 !py-2.5 !text-xs"
          >
            {copiedFor === `${credentials.user}:${credentials.pass}` ? "Copied ✓ — paste it to them privately" : "Copy handoff message"}
          </button>
          <p className="mt-2 text-xs text-muted">
            Button not working? Click-drag across the username and password above and press Ctrl+C to copy them by hand.
          </p>
        </section>
      )}

      {/* ── keys on the ring ── */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mlabel">Keys on the ring</p>
            <h2 className="font-display text-xl font-bold">Every account, one tier each</h2>
            <p className="mt-1 text-xs text-muted">A key's tier is a single field — change it here and every door updates.</p>
          </div>
          <button onClick={() => openCreate()} className="btn-ghost !py-2 !text-xs">
            <Plus size={12} /> Cut a key by hand
          </button>
        </div>

        {loading && <p className="mt-4 text-sm text-muted">Loading accounts…</p>}
        {err && <p className="mt-4 text-sm text-red-600">{err}</p>}

        <div className="fm-card mt-4 overflow-x-auto">
          <table className="fm-table w-full min-w-[760px]">
            <thead>
              <tr><th>Username</th><th>Name</th><th>Tier</th><th>Status</th><th>Created</th><th>Change tier</th></tr>
            </thead>
            <tbody>
              {team.map((m) => {
                const status =
                  m.role === "trainee"
                    ? m.trainingCompletedAt
                      ? "training complete — call pending"
                      : m.notApprovedAt
                        ? "not approved — kept the gift site"
                        : "in training"
                    : m.role === "rep"
                      ? `rep since ${m.promotedToRepAt ? new Date(m.promotedToRepAt).toLocaleDateString() : "—"}`
                      : "admin";
                return (
                  <tr key={m.user}>
                    <td className="font-mono text-xs font-bold">{m.user}</td>
                    <td className="font-display font-bold">{m.name}{m.email ? <span className="block text-[11px] font-normal text-muted">{m.email}</span> : null}</td>
                    <td>
                      <span className={cn(
                        "rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest",
                        tierOf(m.role) === 3 ? "border-ember/40 bg-ember/10 text-ember" : tierOf(m.role) === 2 ? "border-go/40 bg-go/10 text-go" : "border-line bg-paper-2 text-muted"
                      )}>
                        {ROLE_LABEL[m.role] || m.role}
                      </span>
                    </td>
                    <td className="text-xs text-muted">{status}</td>
                    <td className="text-xs text-muted">{m.createdAt ? new Date(m.createdAt).toLocaleDateString() : "—"}</td>
                    <td>
                      {m.role === "rep" && (
                        <button
                          type="button"
                          onClick={() => void toggleW9(m.user, !m.w9OnFile)}
                          title="Commission can't be paid to a rep until a W-9 is on file. Only the flag is stored."
                          className={cn(
                            "mr-2 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest transition-colors",
                            m.w9OnFile ? "border-go/40 bg-go/10 text-go" : "border-ember/40 bg-ember/10 text-ember"
                          )}
                        >
                          W-9 {m.w9OnFile ? "on file" : "missing"}
                        </button>
                      )}
                      <select
                        className="fm-input !py-1.5 text-xs"
                        value={m.role}
                        onChange={(e) => void changeRole(m.user, e.target.value as Role)}
                      >
                        <option value="trainee">Trainee</option>
                        <option value="rep">Rep</option>
                        <option value="owner">Admin</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
              {!loading && team.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-muted">No accounts yet — approve an applicant above or cut a key by hand.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <Check size={12} className="text-go" /> Passwords live hashed on the server — resets happen in Setup.
        </p>
      </section>
    </div>
  );
}

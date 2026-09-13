import { Check, KeyRound, LogOut, Package, Plus, Settings, Tags, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { MLabel } from "../components/ui";
import {
  addCode, changePassword, health, isAuthed, listCodes, listLeads, listOrders, listStaff,
  login, logout, newLead, saveLead, sessionName, sessionRole, validateSession,
  type HealthStatus,
} from "../lib/store";
import type { CodeRecord, LeadRecord, OrderRecord } from "../lib/types";
import { cn } from "../utils/cn";

const STAGES: LeadRecord["stage"][] = ["researched", "built", "called", "won", "lost"];
const STAGE_STYLE: Record<string, string> = {
  researched: "bg-paper-2 text-muted border-line",
  built: "bg-ink text-white border-ink",
  called: "bg-ember/10 text-ember border-ember/40",
  won: "bg-go/10 text-go border-go/40",
  lost: "bg-red-50 text-red-600 border-red-200",
};

export default function Admin() {
  const [authed, setAuthed] = useState(isAuthed());
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"pipeline" | "orders" | "codes" | "setup">("pipeline");

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [codes, setCodes] = useState<CodeRecord[]>([]);
  const [newPct, setNewPct] = useState(10);
  const [newNote, setNewNote] = useState("");
  const [flash, setFlash] = useState("");

  const [status, setStatus] = useState<HealthStatus | null | undefined>(undefined);
  const [staff, setStaff] = useState<{ user: string; name: string; role: string }[]>([]);
  const [pwCur, setPwCur] = useState("");
  const [pwNext, setPwNext] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [resetUser, setResetUser] = useState("");
  const [resetPass, setResetPass] = useState("");
  const [resetMsg, setResetMsg] = useState("");

  async function refresh() {
    setLeads(await listLeads());
    setOrders(await listOrders());
    setCodes(await listCodes());
    setStatus(await health());
    if (sessionRole() === "owner") setStaff(await listStaff());
  }
  useEffect(() => {
    let alive = true;
    void (async () => {
      const ok = await validateSession();
      if (!alive) return;
      setAuthed(ok);
      if (ok) await refresh();
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (authed) void refresh();
  }, [authed]);

  async function doLogin(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await login(user, pass);
      if (r.ok) {
        setAuthed(true);
        setPass("");
      } else setErr(r.error || "Nope.");
    } catch {
      setErr("Couldn't reach the staff server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function update(l: LeadRecord) {
    await saveLead(l);
    setLeads(await listLeads());
  }

  if (!authed) {
    return (
      <div className="fixed inset-0 z-[60] grid place-items-center bg-ink px-5">
        <form onSubmit={doLogin} className="fm-card w-full max-w-sm bg-white p-8">
          <MLabel ember>Staff portal</MLabel>
          <h1 className="font-display mt-3 text-2xl font-extrabold">Clock in.</h1>
          <p className="mt-1 text-sm text-muted">Owner-issued credentials only. Activity logs to your name.</p>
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
          <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-widest text-muted">demo: owner / start-tonight</p>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <MLabel ember>Staff portal</MLabel>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight">Morning, {sessionName()}.</h1>
          <p className="mt-1 text-sm text-muted">Research → build 2–3 → call & close. The playbook never changes.</p>
        </div>
        <button
          onClick={() => { logout(); setAuthed(false); }}
          className="btn-ghost !py-2 !text-xs"
        >
          <LogOut size={13} /> Clock out
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {(
          [
            ["pipeline", "Pipeline", <Users size={14} key="u" />],
            ["orders", "Orders", <Package size={14} key="p" />],
            ["codes", "Codes", <Tags size={14} key="t" />],
            ["setup", "Setup", <Settings size={14} key="s" />],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 font-display text-xs font-bold transition-all",
              tab === id ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-ink"
            )}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {/* ── pipeline ── */}
      {tab === "pipeline" && (
        <div className="mt-8">
          <button
            onClick={async () => { await saveLead(newLead(sessionName(), "")); setLeads(await listLeads()); }}
            className="btn-ember !py-2.5 !text-xs"
          >
            <Plus size={14} /> New lead from research
          </button>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {leads.map((l) => (
              <div key={l.id} className="fm-card p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-ember">{l.code} · {l.owner}</p>
                    <input
                      className="font-display mt-1 w-full bg-transparent text-lg font-bold outline-none placeholder:text-muted"
                      placeholder="Business name"
                      value={l.business}
                      onChange={(e) => update({ ...l, business: e.target.value })}
                    />
                    <input
                      className="mt-1 w-full bg-transparent text-xs text-muted outline-none placeholder:text-muted"
                      placeholder="City · industry"
                      value={`${l.city}${l.industry ? " · " + l.industry : ""}`}
                      onChange={(e) => {
                        const [city, industry] = e.target.value.split(" · ");
                        update({ ...l, city: city || "", industry: industry || "" });
                      }}
                    />
                  </div>
                  <span className={cn("shrink-0 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest", STAGE_STYLE[l.stage])}>
                    {l.stage}
                  </span>
                </div>

                <div className="mt-4 grid gap-2">
                  {(
                    [
                      ["privatelyOwned", "Privately owned — not a chain"],
                      ["established5yr", "In business 5+ years"],
                      ["weakWebPresence", "Little / no web presence"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink/80">
                      <span
                        className={cn(
                          "grid h-5 w-5 place-items-center rounded border transition-all",
                          l[key] ? "border-go bg-go text-white" : "border-line bg-white"
                        )}
                        onClick={(e) => { e.preventDefault(); update({ ...l, [key]: !l[key] }); }}
                      >
                        {l[key] && <Check size={13} />}
                      </span>
                      {label}
                    </label>
                  ))}
                </div>

                <textarea
                  className="fm-input mt-4 !py-2 text-xs"
                  rows={2}
                  placeholder="Notes — 22 yrs in, FB page only, owner's son runs it…"
                  value={l.notes}
                  onChange={(e) => update({ ...l, notes: e.target.value })}
                />

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {STAGES.map((s) => (
                    <button
                      key={s}
                      onClick={() => update({ ...l, stage: s })}
                      className={cn(
                        "rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest transition-all",
                        l.stage === s ? STAGE_STYLE[s] : "border-line text-muted hover:border-ink hover:text-ink"
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {leads.length === 0 && (
              <p className="text-sm text-muted">No leads yet. Morning research first — then log them here.</p>
            )}
          </div>
        </div>
      )}

      {/* ── orders ── */}
      {tab === "orders" && (
        <div className="fm-card mt-8 overflow-x-auto">
          <table className="fm-table w-full min-w-[640px]">
            <thead>
              <tr><th>Order</th><th>Template</th><th>Pages</th><th>Plan</th><th>Amount</th><th>Status</th><th>Date</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="font-mono text-xs">{o.id}</td>
                  <td>{o.templateName}</td>
                  <td>{o.pages}</td>
                  <td>{o.plan}</td>
                  <td className="font-display font-bold">${o.amount}</td>
                  <td>
                    <span className={cn("rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase", o.status === "paid" ? "border-go/40 bg-go/10 text-go" : o.status === "demo" ? "border-line bg-paper-2 text-muted" : "border-ember/40 bg-ember/10 text-ember")}>
                      {o.status}
                    </span>
                  </td>
                  <td className="text-xs text-muted">{new Date(o.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={7} className="py-8 text-center text-muted">No orders yet — they'll land here the moment checkout runs.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── codes ── */}
      {tab === "codes" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="fm-card overflow-x-auto">
            <table className="fm-table w-full min-w-[480px]">
              <thead><tr><th>Code</th><th>Kind</th><th>Value</th><th>Note</th></tr></thead>
              <tbody>
                {codes.map((c) => (
                  <tr key={c.code}>
                    <td className="font-mono font-semibold text-ember">{c.code}</td>
                    <td className="capitalize text-muted">{c.kind}</td>
                    <td>{c.value ? `${c.value}%` : "—"}</td>
                    <td className="text-xs text-muted">{c.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="fm-card h-fit p-6">
            <p className="mlabel">Mint a discount code</p>
            <label className="mt-4 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Percent off</span>
              <input type="number" min={5} max={50} className="fm-input" value={newPct} onChange={(e) => setNewPct(Number(e.target.value))} />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Note</span>
              <input className="fm-input" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Fall fair special" />
            </label>
            <button
              onClick={async () => {
                const r = await addCode("discount", newPct, newNote);
                setFlash(`Minted ${r.code} — ${newPct}% off.`);
                setCodes(await listCodes());
              }}
              className="btn-ember mt-4 w-full justify-center !py-2.5 !text-xs"
            >
              <Plus size={14} /> Mint code
            </button>
            {flash && <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-widest text-go">{flash}</p>}
          </div>
        </div>
      )}

      {/* ── setup: hookup status + passwords ── */}
      {tab === "setup" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="fm-card h-fit p-6">
            <p className="mlabel">Hookup status</p>
            <p className="mt-1 text-xs text-muted">Green means money and orders flow. Red tells you exactly what to add in <span className="font-mono">server/.env</span>.</p>
            <div className="mt-5 space-y-3">
              <StatusRow
                ok={status != null}
                label="Staff server"
                hint={status === undefined ? "Checking…" : status === null ? "Not reachable — run: node server/index.mjs" : "Online — logins, orders & codes sync here."}
              />
              <StatusRow
                ok={!!status?.stripe}
                label="Stripe payments"
                hint={status?.stripe ? "Connected — checkout takes real cards." : "Add STRIPE_SECRET_KEY in server/.env, restart server."}
              />
              <StatusRow
                ok={!!status?.membershipPrice}
                label="Membership price ($49/mo)"
                hint={status?.membershipPrice ? "Recurring price set." : "Create the $49/mo price in Stripe → STRIPE_MEMBERSHIP_PRICE_ID."}
              />
              <StatusRow
                ok={!!status?.webhook}
                label="Stripe webhook (marks orders paid)"
                hint={status?.webhook ? "Signing secret set." : "Point a webhook at /api/stripe-webhook → STRIPE_WEBHOOK_SECRET."}
              />
              <StatusRow
                ok={!!status?.model}
                label="AI model (optional)"
                hint={status?.model ? "Local model connected." : "Not set — fine. The built-in engine + Type-it-yourself cover it."}
              />
            </div>
            <button onClick={() => refresh()} className="btn-ghost mt-5 w-full justify-center !py-2 !text-xs">
              Re-check connections
            </button>
          </div>

          <div className="space-y-8">
            <div className="fm-card p-6">
              <p className="mlabel">Change my password</p>
              <label className="mt-4 block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Current password</span>
                <input type="password" className="fm-input" value={pwCur} onChange={(e) => setPwCur(e.target.value)} autoComplete="current-password" />
              </label>
              <label className="mt-3 block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">New password (8+ characters)</span>
                <input type="password" className="fm-input" value={pwNext} onChange={(e) => setPwNext(e.target.value)} autoComplete="new-password" />
              </label>
              <button
                onClick={async () => {
                  const r = await changePassword(pwCur, pwNext);
                  setPwMsg(r.ok ? "Password changed. Use the new one next time you clock in." : r.error || "Couldn't change it.");
                  if (r.ok) {
                    setPwCur("");
                    setPwNext("");
                  }
                }}
                className="btn-ember mt-4 w-full justify-center !py-2.5 !text-xs"
              >
                <KeyRound size={14} /> Update password
              </button>
              {pwMsg && <p className="mt-3 text-center text-xs text-muted">{pwMsg}</p>}
            </div>

            {sessionRole() === "owner" && (
              <div className="fm-card p-6">
                <p className="mlabel">Staff accounts</p>
                <div className="mt-3 space-y-2">
                  {staff.map((s) => (
                    <div key={s.user} className="flex items-center justify-between rounded-xl border border-line px-4 py-2.5 text-sm">
                      <span className="font-display font-bold">{s.name} <span className="font-mono text-[11px] font-normal text-muted">({s.user})</span></span>
                      <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted">{s.role}</span>
                    </div>
                  ))}
                  {staff.length === 0 && <p className="text-xs text-muted">Start the staff server to manage accounts.</p>}
                </div>
                <p className="mlabel mt-6">Reset a staff password</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <input className="fm-input" placeholder="username" value={resetUser} onChange={(e) => setResetUser(e.target.value)} />
                  <input type="password" className="fm-input" placeholder="new password" value={resetPass} onChange={(e) => setResetPass(e.target.value)} autoComplete="new-password" />
                </div>
                <button
                  onClick={async () => {
                    const r = await changePassword("", resetPass, resetUser);
                    setResetMsg(r.ok ? `Password for “${resetUser.trim()}” reset.` : r.error || "Couldn't reset it.");
                    if (r.ok) {
                      setResetUser("");
                      setResetPass("");
                    }
                  }}
                  className="btn-ghost mt-3 w-full justify-center !py-2.5 !text-xs"
                >
                  Reset staff password
                </button>
                {resetMsg && <p className="mt-3 text-center text-xs text-muted">{resetMsg}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusRow({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line px-4 py-3">
      <span className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", ok ? "bg-go" : "bg-red-500")} />
      <div>
        <p className="font-display text-sm font-bold">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{hint}</p>
      </div>
    </div>
  );
}

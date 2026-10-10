import { Check, CircleDollarSign, Clock, HandCoins, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import PortalGate from "../components/PortalGate";
import { MLabel } from "../components/ui";
import { COMMISSION_RATE } from "../config/site";
import {
  commissions, isAdmin, listTeam, markSalePaid, reverseSale,
  type CommissionSummary,
} from "../lib/portal";
import { cn } from "../utils/cn";

/* ── /commissions — one ledger per rep (dossier §2, §7) ──────────────
 * Rep: own only — base sales + paid additions, pending vs paid.
 * Admin: every rep's ledger, and the paid-flip (D pays from this
 * ledger when the money lands, same mechanism as Deals & pay).     */

const money = (n: number | null | undefined) =>
  n == null ? "—" : `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const pct = `${Math.round(COMMISSION_RATE * 100)}%`;

function SummaryCards({ s }: { s: CommissionSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="fm-card p-5">
        <p className="mlabel">All-time commission</p>
        <p className="font-display mt-2 text-3xl font-extrabold text-ember">{money(s.totals.salesCommission + s.totals.additionsCommission)}</p>
        <p className="mt-1 text-xs text-muted">{pct} of every sale + every shipped addition</p>
      </div>
      <div className="fm-card p-5">
        <p className="mlabel flex items-center gap-1.5"><Check size={11} className="text-go" /> Paid out</p>
        <p className="font-display mt-2 text-3xl font-extrabold text-go">{money(s.totals.paidCommission)}</p>
        <p className="mt-1 text-xs text-muted">Sales D flipped to paid + shipped additions</p>
      </div>
      <div className="fm-card p-5">
        <p className="mlabel flex items-center gap-1.5"><Clock size={11} className="text-ember" /> Pending</p>
        <p className="font-display mt-2 text-3xl font-extrabold">{money(s.totals.pendingCommission)}</p>
        <p className="mt-1 text-xs text-muted">Unpaid sales + additions not yet shipped</p>
      </div>
    </div>
  );
}

function Ledger({ s, admin, onPaid }: { s: CommissionSummary; admin: boolean; onPaid: () => void }) {
  return (
    <div className="mt-6 space-y-8">
      <div className="fm-card overflow-x-auto">
        <table className="fm-table w-full min-w-[720px]">
          <thead>
            <tr><th>Closed</th><th>Business</th><th>Build</th><th className="!text-right">Sale</th><th className="!text-right">{pct}</th><th className="!text-right">Bonus</th><th className="!text-right">You make</th><th>Status</th></tr>
          </thead>
          <tbody>
            {s.sales.map((x) => (
              <tr key={x.id}>
                <td className="text-xs text-muted">{new Date(x.closedAt).toLocaleDateString()}</td>
                <td>
                  <span className="font-display font-bold">{x.business}</span>
                  {x.coRepId && <span className="ml-2 rounded-full bg-ink/5 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-muted">Team · {x.isSharedPartnerView ? `with ${x.repId}` : `with ${x.coRepId}`}</span>}
                  {x.monthlyTier && <span className="ml-2 rounded-full bg-ember/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-ember">tier {x.monthlyTier} monthly</span>}
                  {x.notes && <p className="mt-0.5 max-w-[240px] truncate text-[11px] text-muted" title={x.notes}>{x.notes}</p>}
                </td>
                <td className="text-xs text-muted">{x.kind === "custom" ? "custom" : `${x.pages ?? "—"} pg template`}</td>
                <td className="text-right font-display font-bold">{money(x.amount)}</td>
                <td className="text-right">{money(x.commissionBase)}</td>
                <td className="text-right">{x.commissionBonus ? <span className="text-go">+{money(x.commissionBonus)}</span> : <span className="text-muted">—</span>}</td>
                <td className="text-right font-display font-bold text-ember">{money(x.commissionTotal)}</td>
                <td>
                  {x.reversedAt ? (
                    <span className="rounded-full border border-ink/30 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted">
                      reversed · {x.reversedKind}{x.clawbackAmount ? ` · recover ${money(x.clawbackAmount)}` : ""}
                    </span>
                  ) : admin ? (
                    <button
                      onClick={async () => {
                        if (x.paidAt) return;
                        const amt = window.prompt(`Amount actually received for ${x.business} (list was $${x.amount}):`, String(x.amount));
                        if (amt === null) return;
                        const ref = window.prompt("Payment reference (Cash App ID, Stripe ID, check #). Must be unique:");
                        if (ref === null) return;
                        const res = await markSalePaid(x.id, Number(amt), ref);
                        if (!res.ok) window.alert(res.error === "w9-missing"
                          ? "Not marked paid: the rep's W-9 isn't on file. Record it under Team first."
                          : `Not marked paid: ${res.error ?? "error"}`);
                        onPaid();
                      }}
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest transition-colors hover:border-ink",
                        x.paidAt ? "border-go/40 bg-go/10 text-go" : "border-ember/40 bg-ember/10 text-ember"
                      )}
                      title={x.paidAt ? `Paid out ${new Date(x.paidAt).toLocaleDateString()}` : x.coRepId ? "Mark both recorded rep shares paid after confirming both payouts" : "Mark paid out to the rep"}
                    >
                      {x.paidAt ? "paid" : "pending"}
                    </button>
                  ) : (
                    <span className={cn("rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase", x.paidAt ? "border-go/40 bg-go/10 text-go" : "border-ember/40 bg-ember/10 text-ember")}>
                      {x.paidAt ? "paid" : "pending"}
                    </span>
                  )}
                  {admin && !x.reversedAt && (
                    <button
                      onClick={async () => {
                        const kind = window.prompt("Reverse this sale. Type: refund, chargeback, or void", "refund");
                        if (kind === null) return;
                        const k = kind.trim().toLowerCase();
                        if (!["refund", "chargeback", "void"].includes(k)) return window.alert("Type refund, chargeback, or void.");
                        const ref = window.prompt(x.paidAt ? "Refund or dispute reference (required, unique):" : "Reference (optional):", "");
                        if (ref === null) return;
                        const note = window.prompt("Note (optional):", "") ?? "";
                        const res = await reverseSale(x.id, k as "refund" | "chargeback" | "void", ref, note);
                        if (!res.ok) window.alert(`Not reversed: ${res.error ?? "error"}`);
                        onPaid();
                      }}
                      className="ml-2 rounded-full border border-ink/20 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted transition-colors hover:border-ink hover:text-ink"
                    >
                      reverse
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {s.sales.length === 0 && (
              <tr><td colSpan={8} className="py-6 text-center text-muted">No sales yet. The queue is where they start.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {s.additions.length > 0 && (
        <div className="fm-card overflow-x-auto">
          <table className="fm-table w-full min-w-[680px]">
            <thead>
              <tr><th>Requested</th><th>Business</th><th>Type</th><th>Work</th><th className="!text-right">Price</th><th className="!text-right">Your cut</th><th>Status</th></tr>
            </thead>
            <tbody>
              {s.additions.map((a) => (
                <tr key={a.id}>
                  <td className="text-xs text-muted">{new Date(a.requestedAt).toLocaleDateString()}</td>
                  <td className="font-display font-bold">{a.business}</td>
                  <td className="text-xs capitalize">{a.type}</td>
                  <td className="max-w-[220px] truncate text-xs text-muted" title={a.description}>{a.description}</td>
                  <td className="text-right font-display font-bold">{money(a.price)}</td>
                  <td className="text-right font-display font-bold text-ember">{money(a.commission)}</td>
                  <td>
                    <span className={cn(
                      "rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase",
                      a.buildStatus === "shipped" ? "border-go/40 bg-go/10 text-go" : a.buildStatus === "building" ? "border-ink bg-ink text-white" : "border-ember/40 bg-ember/10 text-ember"
                    )}>
                      {a.buildStatus}{a.paymentStatus === "paid" ? "" : " · unpaid"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-line px-4 py-2.5 text-[11px] text-muted">
            Additions pay out the day they ship. Unshipped lines count as pending above.
          </p>
        </div>
      )}
    </div>
  );
}

function CommissionsPage({ user }: { user: { user: string; name: string; role: string } }) {
  const admin = isAdmin(user.role);
  const [rep, setRep] = useState("");
  const [team, setTeam] = useState<{ user: string; name: string; role: string }[]>([]);
  const [data, setData] = useState<CommissionSummary[] | null>(null);
  const [err, setErr] = useState("");

  const reload = useCallback(async () => {
    try {
      setData(await commissions(admin && rep ? rep : undefined));
      setErr("");
    } catch {
      setErr("Couldn't reach the server.");
    }
  }, [admin, rep]);

  useEffect(() => {
    void reload();
    if (admin) void listTeam().then((t) => setTeam(t.filter((m) => m.role === "rep" || m.role === "trainee")));
  }, [reload, admin]);

  if (err) return <div className="mx-auto max-w-3xl px-5 pt-40 pb-24 text-center text-sm text-muted">{err}</div>;
  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-5 pt-40 pb-24 text-center">
        <p className="mlabel flex items-center justify-center gap-2"><Loader2 size={14} className="animate-spin text-ember" /> Crunching your numbers…</p>
      </div>
    );
  }

  const view = admin && rep ? data.filter((s) => s.rep === rep) : data;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <MLabel ember>{admin ? "Admin — every rep's ledger" : "Your ledger"}</MLabel>
          <h1 className="font-display mt-2 flex items-center gap-3 text-3xl font-extrabold tracking-tight md:text-4xl">
            <HandCoins size={30} className="text-ember" /> Commissions.
          </h1>
          <p className="mt-1 text-sm text-muted">
            {pct} base commission on recorded sales and shipped additions, computed server-side. The legacy $50 tier 3–4 monthly-plan bonus is inactive because no tiered monthly product is currently offered.
          </p>
        </div>
      </div>

      {admin && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="mlabel">Rep</span>
          {team.map((m) => (
            <button
              key={m.user}
              onClick={() => setRep(m.user)}
              className={cn(
                "rounded-full border px-4 py-1.5 font-display text-xs font-bold transition-all",
                (rep || team[0]?.user) === m.user ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-ink"
              )}
            >
              {m.name}
            </button>
          ))}
          {team.length === 0 && <span className="text-xs text-muted">No reps with activity yet.</span>}
        </div>
      )}

      {view.map((s) => (
        <div key={s.rep} className="mt-8">
          {admin && (
            <p className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted">
              <CircleDollarSign size={13} className="text-ember" /> {s.rep}
            </p>
          )}
          <SummaryCards s={s} />
          <Ledger s={s} admin={admin} onPaid={reload} />
        </div>
      ))}
      {view.length === 0 && (
        <p className="mt-10 rounded-xl border border-dashed border-line bg-paper-2/50 px-5 py-8 text-center text-sm text-muted">
          Nothing on this ledger yet — closes and additions land here the moment they're logged.
        </p>
      )}
    </div>
  );
}

export default function Commissions() {
  return (
    <PortalGate minTier={2} area="commissions">
      {(user) => <CommissionsPage user={user} />}
    </PortalGate>
  );
}

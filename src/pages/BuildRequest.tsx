import { Check, FilePlus2, Loader2, Settings2, Trash2, Wrench } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import PortalGate from "../components/PortalGate";
import { MLabel } from "../components/ui";
import { ADDITION_CATALOG, COMMISSION_RATE } from "../config/site";
import {
  cancelAddition, createAddition, isAdmin, listAdditions, listSales, updateAddition,
  type AdditionRecord, type AdditionType, type SaleRecord,
} from "../lib/portal";
import { cn } from "../utils/cn";

/* ── /build-request — the addition/upsell pipeline (dossier §6) ──────
 * Catalog additions auto-price at the listed rates; custom additions
 * require an owner-approved quote and are subject to the API's $1M
 * sanity ceiling. The app records payment/build states but does not collect
 * addition payments or issue rep payouts.                         */

const money = (n: number | null | undefined) =>
  n == null ? "—" : `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const pct = `${Math.round(COMMISSION_RATE * 100)}%`;

const TYPE_LABEL: Record<AdditionType, string> = { page: "New page", feature: "New feature", custom: "Custom work" };

const BUILD_STYLE: Record<string, string> = {
  quoted: "border-ember/40 bg-ember/10 text-ember",
  building: "border-ink bg-ink text-white",
  shipped: "border-go/40 bg-go/10 text-go",
};

function RequestForm({ sales, onDone }: { sales: SaleRecord[]; onDone: () => void }) {
  const [saleId, setSaleId] = useState(sales[0]?.id || "");
  const [type, setType] = useState<AdditionType>("page");
  const [description, setDescription] = useState("");
  const [suggested, setSuggested] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const catalog = ADDITION_CATALOG.find((c) => c.id === type);
  const chosenSale = sales.find((s) => s.id === saleId);

  async function submit() {
    if (busy || !description.trim()) {
      setErr("Describe the work first.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const r = await createAddition({
        saleId: saleId || undefined,
        business: chosenSale?.business || "",
        type,
        description,
        suggestedPrice: type === "custom" ? Number(suggested) || undefined : undefined,
        notes,
      });
      if (!r.ok) {
        const messages: Record<string, string> = {
          "pick-a-type": "Pick a type.",
          "describe-the-work": "Describe the work first.",
          "no-such-sale": "That sale doesn't exist — refresh.",
          "not-your-sale": "That's another rep's sale.",
        };
        setErr(messages[r.error || ""] || "The server didn't accept that. Try again.");
        return;
      }
      setDescription("");
      setSuggested("");
      setNotes("");
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fm-card p-6">
      <p className="mlabel">Request an addition</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        On a site you sold. Catalog items use listed prices; custom work needs an owner-approved quote, up to the API's $1,000,000 limit. The app blocks building until the owner records verified payment; it does not collect payment here.
      </p>

      {sales.length > 0 ? (
        <label className="mt-4 block">
          <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Which sold site?</span>
          <select className="fm-input" value={saleId} onChange={(e) => setSaleId(e.target.value)}>
            {sales.map((s) => (
              <option key={s.id} value={s.id}>{s.business} — {money(s.amount)} ({new Date(s.closedAt).toLocaleDateString()})</option>
            ))}
          </select>
        </label>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-line bg-paper-2/60 px-4 py-3 text-xs text-muted">
          No sold sites on your ledger yet — additions attach to a sale, so close one first.
        </p>
      )}

      <p className="mb-1.5 mt-4 font-display text-[11px] font-bold uppercase tracking-wider text-muted">What kind?</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {([...ADDITION_CATALOG.map((c) => ({ id: c.id, label: c.label, sub: `${money(c.price)} · your cut ${money(c.price * COMMISSION_RATE)}`, blurb: c.blurb })),
          { id: "custom" as const, label: "Custom work", sub: "Owner quote · $1M API limit", blurb: "Past the catalog — owner-approved pricing, with the same 25% base commission." },
        ]).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setType(opt.id)}
            className={cn("rounded-xl border px-3 py-2.5 text-left transition-all", type === opt.id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink")}
          >
            <span className="block font-display text-sm font-bold">{opt.label}</span>
            <span className={cn("block font-mono text-[9px] uppercase tracking-widest", type === opt.id ? "text-white/60" : "text-muted")}>{opt.sub}</span>
          </button>
        ))}
      </div>
      {catalog && <p className="mt-2 text-xs text-muted">{catalog.blurb}</p>}

      <label className="mt-4 block">
        <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Describe the work</span>
        <textarea
          className="fm-input !py-2 text-sm"
          rows={3}
          placeholder="A gallery page for last month's job photos, linked from the homepage…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      {type === "custom" && (
        <label className="mt-3 block">
          <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Your suggested quote (optional — D decides)</span>
          <input type="number" min={25} max={1000000} step={25} className="fm-input" placeholder="What you think it's worth" value={suggested} onChange={(e) => setSuggested(e.target.value)} />
        </label>
      )}
      <input className="fm-input mt-3 !py-2 text-sm" placeholder="Notes for D (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />

      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      <button onClick={() => void submit()} disabled={busy || !saleId} className="btn-ember mt-4 !py-2.5 !text-xs disabled:opacity-50">
        {busy ? <><Loader2 size={13} className="animate-spin" /> Submitting…</> : <><FilePlus2 size={13} /> Submit request</>}
      </button>
    </div>
  );
}

function RepRequests({ onChanged }: { onChanged: () => void }) {
  const [rows, setRows] = useState<AdditionRecord[] | null>(null);
  useEffect(() => {
    void listAdditions().then(setRows);
  }, []);
  if (!rows || rows.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="font-display text-xl font-extrabold">Your requests</h2>
      <div className="mt-4 space-y-3">
        {rows.map((a) => (
          <div key={a.id} className="fm-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-ember">{a.id} · {TYPE_LABEL[a.type]} · {a.business}</p>
                <p className="mt-1 text-sm leading-relaxed">{a.description}</p>
                {a.notes && <p className="mt-1 text-xs text-muted">Note: {a.notes}</p>}
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className={cn("rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest", BUILD_STYLE[a.buildStatus])}>
                  {a.buildStatus}{a.paymentStatus === "paid" ? " · paid" : " · awaiting payment"}
                </span>
                <p className="text-sm">
                  {a.price == null
                    ? <span className="text-xs text-muted">quote pending — D prices custom work</span>
                    : <>{money(a.price)} to customer · <span className="font-display font-bold text-ember">{money(a.commission)}</span> to you{a.buildStatus === "shipped" ? " · paid out" : ""}</>}
                </p>
                {a.buildStatus === "quoted" && a.paymentStatus === "pending" && (
                  <button
                    onClick={async () => { await cancelAddition(a.id); onChanged(); }}
                    className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-muted hover:text-red-600"
                  >
                    <Trash2 size={11} /> cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Admin management: price the customs, collect payment, ship the work. */
function AdminAdditions() {
  const [rows, setRows] = useState<AdditionRecord[] | null>(null);
  const [err, setErr] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});

  const reload = useCallback(async () => {
    try {
      setRows(await listAdditions());
    } catch {
      setErr("Couldn't reach the server.");
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);

  async function patch(id: string, body: Parameters<typeof updateAddition>[1]) {
    const r = await updateAddition(id, body);
    if (!r.ok) setErr(r.error === "collect-payment-first" ? "Verify funds and record payment before building; additions are not paid through this page." : r.error || "Couldn't update that.");
    else setErr("");
    await reload();
  }

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <MLabel ember>Admin — additions pipeline</MLabel>
      <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Quotes, payments, shipping.</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Approve the quote and record confirmed payment before building. Shipping records the status and commission; the owner handles any rep payout separately. No payment or payout is issued automatically by this page.
      </p>
      {err && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

      <div className="mt-8 space-y-3">
        {(rows || []).map((a) => (
          <div key={a.id} className="fm-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-widest text-ember">
                  {a.id} · {TYPE_LABEL[a.type]} · {a.business} · rep {a.repId}
                </p>
                <p className="mt-1 text-sm leading-relaxed">{a.description}</p>
                {a.notes && <p className="mt-1 text-xs text-muted">Rep's note: {a.notes}</p>}
              </div>
              <span className={cn("shrink-0 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest", BUILD_STYLE[a.buildStatus])}>
                {a.buildStatus} · {a.paymentStatus}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {a.price == null ? (
                <span className="flex items-center gap-2">
                  <input
                    type="number"
                    min={25}
                    max={1000000}
                    step={25}
                    className="fm-input !w-32 !py-1.5 text-sm"
                    placeholder="your quote"
                    value={prices[a.id] || ""}
                    onChange={(e) => setPrices({ ...prices, [a.id]: e.target.value })}
                  />
                  <button onClick={() => void patch(a.id, { price: Number(prices[a.id]) })} disabled={!prices[a.id]} className="btn-ember !px-3 !py-1.5 !text-[11px] disabled:opacity-50">
                    <Settings2 size={12} /> Set price ({money(Number(prices[a.id]) * COMMISSION_RATE)} to rep)
                  </button>
                </span>
              ) : (
                <span className="text-xs text-muted">{money(a.price)} · rep cut <strong className="text-ember">{money(a.commission)}</strong></span>
              )}
              {a.paymentStatus === "pending" && a.price != null && (
                <button onClick={() => void patch(a.id, { paymentStatus: "paid" })} className="btn-ember !px-3 !py-1.5 !text-[11px]">
                  <Check size={12} /> Payment collected
                </button>
              )}
              {a.paymentStatus === "paid" && a.buildStatus === "quoted" && (
                <button onClick={() => void patch(a.id, { buildStatus: "building" })} className="btn-ember !px-3 !py-1.5 !text-[11px]">
                  <Wrench size={12} /> Start the build
                </button>
              )}
              {a.paymentStatus === "paid" && a.buildStatus === "building" && (
                <button onClick={() => void patch(a.id, { buildStatus: "shipped" })} className="btn-ember !px-3 !py-1.5 !text-[11px]">
                  <Check size={12} /> Shipped — pay out today
                </button>
              )}
            </div>
          </div>
        ))}
        {rows && rows.length === 0 && <p className="text-sm text-muted">No addition requests yet — reps submit them on their sold sites.</p>}
        {!rows && <p className="text-sm text-muted">Loading…</p>}
      </div>
    </div>
  );
}

function RepBuildRequest() {
  const [sales, setSales] = useState<SaleRecord[] | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    void listSales().then(setSales);
  }, [tick]);

  if (!sales) {
    return (
      <div className="mx-auto max-w-3xl px-5 pt-40 pb-24 text-center">
        <p className="mlabel flex items-center justify-center gap-2"><Loader2 size={14} className="animate-spin text-ember" /> Loading…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <MLabel ember>Build request — additions on sold sites</MLabel>
      <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">The second dollar.</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        The easiest sell is the customer who already said yes. Page {money(ADDITION_CATALOG[0].price)} · feature {money(ADDITION_CATALOG[1].price)} ·
        custom quoted by the owner, up to the API's $1,000,000 limit — your base cut is {pct}.
      </p>
      <div className="mt-8">
        <RequestForm key={tick} sales={sales} onDone={() => setTick((t) => t + 1)} />
      </div>
      <RepRequests onChanged={() => setTick((t) => t + 1)} />
    </div>
  );
}

export default function BuildRequest() {
  return (
    <PortalGate minTier={2} area="build requests">
      {(user) => (isAdmin(user.role) ? <AdminAdditions /> : <RepBuildRequest />)}
    </PortalGate>
  );
}

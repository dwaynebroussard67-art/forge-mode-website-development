import {
  Bot, Check, ChevronDown, Clock, Copy, ExternalLink, Hammer, Loader2, PhoneCall, Play, Plus,
  Target as TargetIcon, ThumbsDown, TrendingUp, Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Markdown from "../components/Markdown";
import PortalGate from "../components/PortalGate";
import { MLabel } from "../components/ui";
import {
  COMMISSION_RATE, TEAM_COMMISSION_RATE, TEAM_REP_COMMISSION_RATE, commissionFor, CUSTOM_MIN, PAGE_PRICING, priceFor,
} from "../config/site";
import { targetToIntelText } from "../lib/intel";
import {
  downloadPacket, getCopilotDrafts, isAdmin, listCommissionPartners, listSales, listTargets, listTeam, logSale, logTargetOutcome,
  pipelineStatus, runPipeline, teamStats,
  type CommissionPartner, type CopilotDrafts, type PipelineStatus, type SaleRecord, type TargetRecord, type TeamStats,
} from "../lib/portal";
import { cn } from "../utils/cn";

/* ── /queue — the rep's daily call queue (dossier §4) ────────────────
 * Morning: only ready targets — business name + spec site, contact
 * hidden. The rep pulls a packet when they're actually about to call;
 * that download is the system's proof of engagement. Every downloaded
 * target needs an outcome: sold (by logging the sale) or declined.  */

const money = (n: number) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const pct = `${Math.round(COMMISSION_RATE * 100)}%`;

function ContactRow({ label, value, tel }: { label: string; value: string; tel?: boolean }) {
  if (!value) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper-2/60 px-3 py-2">
      <span className="font-mono text-[10px] uppercase tracking-widest text-muted">{label}</span>
      <span className="flex items-center gap-2 text-sm font-semibold">
        {tel ? <a href={`tel:${value.replace(/[^0-9+]/g, "")}`} className="hover:text-ember">{value}</a> : value}
        <button
          type="button"
          onClick={() => void navigator.clipboard?.writeText(value)}
          className="font-mono text-[9px] uppercase tracking-widest text-muted hover:text-ember"
        >
          copy
        </button>
      </span>
    </div>
  );
}

/** The sale form shown on a downloaded target — logging the sale IS
 *  the sold outcome (dossier §4). Commission previewed, server-recomputed.
 *  Shared with the training portal's field-practice panel. */
export function SaleForm({ target, onDone }: { target: TargetRecord; onDone: () => void }) {
  const [kind, setKind] = useState<"template" | "custom">("template");
  const [pages, setPages] = useState(3);
  const [amount, setAmount] = useState<string>(String(CUSTOM_MIN));
  const [notes, setNotes] = useState("");
  const [partners, setPartners] = useState<CommissionPartner[]>([]);
  const [partnerId, setPartnerId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const saleAmount = kind === "template" ? priceFor(pages) : Number(amount) || 0;
  const preview = useMemo(() => commissionFor(saleAmount, null, kind === "custom"), [saleAmount, kind]);
  const personalCommission = partnerId ? Math.round(saleAmount * TEAM_REP_COMMISSION_RATE * 100) / 100 : preview.total;
  const teamPool = Math.round(saleAmount * TEAM_COMMISSION_RATE * 100) / 100;

  useEffect(() => {
    void listCommissionPartners().then(setPartners).catch(() => setPartners([]));
  }, []);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const r = await logSale({
        targetId: target.id,
        amount: saleAmount,
        kind,
        pages: kind === "template" ? pages : undefined,
        notes,
        coRepId: partnerId || undefined,
      });
      if (!r.ok) {
        const messages: Record<string, string> = {
          "amount-required": "Enter the agreed sale amount.",
          "amount-unreasonable": "That number doesn't look right — check it.",
          "not-your-target": "That's another rep's target.",
          "team-partner-not-active-rep": "Choose an active sales representative for the shared sale.",
          "team-partner-must-be-another-rep": "A team sale needs a different rep as the partner.",
          "team-sales-rep-account-required": "Shared commissions are available to approved reps and owner accounts.",
        };
        const m = (r.error || "").match(/^custom-minimum-(\d+)$/);
        if (m) setErr(`Custom builds start at $${m[1]} — no exceptions.`);
        else setErr(messages[r.error || ""] || "The server didn't accept that. Try again.");
        return;
      }
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-go/40 bg-go/5 p-4">
      <p className="font-display text-sm font-bold">Log the close — {target.businessName}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setKind("template")} className={cn("rounded-xl border px-3 py-2 text-left", kind === "template" ? "border-ink bg-ink text-white" : "border-line bg-white")}>
            <span className="block font-display text-xs font-bold">Template</span>
            <span className={cn("block font-mono text-[9px] uppercase", kind === "template" ? "text-white/60" : "text-muted")}>priced by pages</span>
          </button>
          <button type="button" onClick={() => setKind("custom")} className={cn("rounded-xl border px-3 py-2 text-left", kind === "custom" ? "border-ink bg-ink text-white" : "border-line bg-white")}>
            <span className="block font-display text-xs font-bold">Custom</span>
            <span className={cn("block font-mono text-[9px] uppercase", kind === "custom" ? "text-white/60" : "text-muted")}>{money(CUSTOM_MIN)} min</span>
          </button>
        </div>
        {kind === "template" ? (
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-muted">Pages</span>
            <select className="fm-input !py-2 text-sm" value={pages} onChange={(e) => setPages(Number(e.target.value))}>
              {PAGE_PRICING.map((p) => (
                <option key={p.pages} value={p.pages}>{p.pages} page{p.pages > 1 ? "s" : ""} — {money(p.price)}</option>
              ))}
            </select>
          </label>
        ) : (
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-muted">Sale price (≥ {money(CUSTOM_MIN)})</span>
            <input type="number" min={CUSTOM_MIN} step={25} className="fm-input !py-2 text-sm" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
        )}
      </div>
      <label className="mt-3 block max-w-xl">
        <span className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-muted">Shared sale (optional)</span>
        <select className="fm-input !py-2 text-sm" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
          <option value="">Solo sale — 25% commission</option>
          {partners.filter((partner) => partner.user !== target.repId).map((partner) => <option key={partner.user} value={partner.user}>{partner.name}</option>)}
        </select>
        <span className="mt-1 block text-[11px] text-muted">Team deals pay 45% combined, split evenly (22.5% each). Both shares appear in the reps’ ledgers; the owner marks the sale paid after confirming payout.</span>
      </label>
      <p className="mt-3 rounded-lg border border-line bg-paper-2 px-3 py-2 text-[11px] leading-relaxed text-muted">Recurring memberships are paused. The legacy $50 tier 3–4 commission bonus is inactive and cannot be selected here.</p>
      <input className="fm-input mt-3 !py-2 text-sm" placeholder="Notes — agreed scope or customer follow-up" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-go/40 bg-white px-4 py-3">
        <div className="text-xs text-muted">
          Agreed amount <strong className="text-ink">{money(preview.amount)}</strong> · {partnerId ? `${Math.round(TEAM_REP_COMMISSION_RATE * 100)}% each · ${money(teamPool)} total pool` : `${pct} solo commission`} pending owner review
        </div>
        <div className="flex items-center gap-3">
          <span className="font-display text-lg font-extrabold text-ember">{money(personalCommission)}<span className="ml-1 text-[10px] font-bold uppercase tracking-widest text-muted">yours</span></span>
          <button onClick={() => void submit()} disabled={busy} className="btn-ember !px-4 !py-2 !text-xs disabled:opacity-60">
            {busy ? <><Loader2 size={12} className="animate-spin" /> Logging…</> : <><Check size={12} /> Log the sale</>}
          </button>
        </div>
      </div>
      {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
    </div>
  );
}

/** A downloaded target: full packet + outcome logging. */
function DownloadedCard({ t, onChanged }: { t: TargetRecord; onChanged: () => void }) {
  const [showSale, setShowSale] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function decline() {
    if (busy) return;
    setBusy(true);
    try {
      await logTargetOutcome(t.id, "declined", note);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fm-card p-6 ring-1 ring-ember/30">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-ember">
            {t.id} · in your hands since {t.downloadedAt ? new Date(t.downloadedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "—"}
          </p>
          <h3 className="font-display mt-1 text-xl font-bold">{t.businessName}</h3>
          <p className="text-xs text-muted">{[t.city, t.industry].filter(Boolean).join(" · ")}{t.source === "demo" ? " · DEMO — do not contact" : t.source === "self_sourced" ? " · self-sourced" : " · operator-supplied"}</p>
        </div>
        <a href={t.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ghost !py-2 !text-xs">
          <ExternalLink size={12} /> Spec site
        </a>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <ContactRow label="Owner" value={t.contactInfo?.owner || ""} />
        <ContactRow label="Phone" value={t.contactInfo?.phone || ""} tel />
        <ContactRow label="Email" value={t.contactInfo?.email || ""} />
        <ContactRow label="Address" value={t.contactInfo?.address || ""} />
        {t.contactInfo && !t.contactInfo.verified && (
          <p className="sm:col-span-2 rounded-lg border border-ember/30 bg-ember/5 px-3 py-2 text-xs text-ink/70">
            Contact details are rep-supplied and unverified. Confirm them against an approved source before outreach.
          </p>
        )}
      </div>

      <details className="mt-4 rounded-xl border border-line bg-paper-2/50 px-4 py-3">
        <summary className="cursor-pointer font-display text-sm font-bold">Pitch notes — read them once out loud</summary>
        <div className="mt-3 text-sm"><Markdown source={t.pitchNotes || ""} /></div>
      </details>

      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => setShowSale((v) => !v)} className="btn-ember !px-4 !py-2 !text-xs">
          <TrendingUp size={12} /> Sold it
        </button>
        <Link
          to={`/builder?intel=${encodeURIComponent(targetToIntelText(t))}`}
          className="btn-ghost !py-2 !text-xs"
          title="Open the Build Studio with this packet's intel already plugged into the brief"
        >
          <Hammer size={12} /> Build in Studio
        </Link>
        <button onClick={() => setDeclineOpen((v) => !v)} className="btn-ghost !py-2 !text-xs">
          <ThumbsDown size={12} /> Declined / couldn't reach
        </button>
      </div>

      <CopilotPanel id={t.id} />
      {showSale && <SaleForm target={t} onDone={onChanged} />}
      {declineOpen && (
        <div className="mt-3 rounded-xl border border-line bg-white p-4">
          <input className="fm-input !py-2 text-sm" placeholder="One line why — 'no budget until spring', 'voicemail twice'…" value={note} onChange={(e) => setNote(e.target.value)} />
          <button onClick={() => void decline()} disabled={busy} className="btn-ghost mt-3 !py-2 !text-xs disabled:opacity-60">
            {busy ? <Loader2 size={12} className="animate-spin" /> : <ThumbsDown size={12} />} Flag it declined
          </button>
        </div>
      )}
    </div>
  );
}

/** A ready target: name + spec site only. Contact stays hidden until
 *  the rep commits by pulling the packet. */
function ReadyCard({ t, onPulled }: { t: TargetRecord; onPulled: () => void }) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function pull() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await downloadPacket(t.id);
      if (r.ok) onPulled();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className="fm-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold">{t.businessName}</h3>
          <p className="text-xs text-muted">
            {[t.city, t.industry].filter(Boolean).join(" · ") || "—"}
            {t.source === "demo" ? " · DEMO — do not contact" : t.source === "self_sourced" ? " · self-sourced" : " · operator-supplied"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href={t.specSiteUrl} target="_blank" rel="noreferrer" className="btn-ghost !py-2 !text-xs">
            <ExternalLink size={12} /> Spec site
          </a>
          {t.source === "demo" ? (
            <span className="rounded-full border border-amber-500/40 bg-amber-50 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-amber-950">
              Development demo — do not contact
            </span>
          ) : confirming ? (
            <>
              <button onClick={() => void pull()} disabled={busy} className="btn-ember !px-4 !py-2 !text-xs disabled:opacity-60">
                {busy ? <><Loader2 size={12} className="animate-spin" /> Pulling…</> : <><PhoneCall size={12} /> Yes — I'm calling now</>}
              </button>
              <button onClick={() => setConfirming(false)} className="btn-ghost !py-2 !text-xs">Not yet</button>
            </>
          ) : (
            <button onClick={() => setConfirming(true)} className="btn-ember !px-4 !py-2 !text-xs">
              <PhoneCall size={12} /> Download packet
            </button>
          )}
        </div>
      </div>
      {confirming && (
        <p className="mt-3 rounded-xl border border-ember/30 bg-ember/5 px-3 py-2 text-xs leading-relaxed text-ink/70">
          The packet is contact info + pitch notes + the site. Pull it <strong>when you're about to dial</strong> — that download is
          the record that you worked this target, and every pulled target needs an outcome today.
        </p>
      )}
      <CopilotPanel id={t.id} demo={t.source === "demo"} />
    </div>
  );
}

/** Rep copilot: drafts only. Nothing is sent from here. The rep edits the
 *  {{placeholders}}, checks the contact against an approved source, and sends
 *  from their own phone or mailbox. */
function CopilotPanel({ id, demo = false }: { id: string; demo?: boolean }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [drafts, setDrafts] = useState<CopilotDrafts | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  if (demo) return null;

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !drafts && !loading) {
      setLoading(true);
      setError("");
      const r = await getCopilotDrafts(id);
      setLoading(false);
      if (r.ok && r.drafts) setDrafts(r.drafts);
      else setError(r.error === "not-draftable-queued" ? "This target isn't built yet." : "Couldn't load drafts right now. Try again in a moment.");
    }
  }

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("failed");
      setTimeout(() => setCopied(""), 2000);
    }
  }

  const block = "mt-2 whitespace-pre-wrap rounded-xl border border-line bg-white p-3 text-xs leading-relaxed";
  const copyBtn = (key: string, text: string) => (
    <button onClick={() => void copy(key, text)} className="btn-ghost mt-2 !py-1 !px-2.5 !text-[10px]">
      {copied === key ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy</>}
    </button>
  );

  return (
    <div className="mt-4">
      <button onClick={() => void toggle()} className="btn-ghost !py-2 !text-xs" aria-expanded={open}>
        <Bot size={12} /> {open ? "Hide drafts" : "Draft help (copilot)"}
      </button>
      {open && (
        <div className="mt-3 rounded-xl border border-line bg-paper-2/40 p-4">
          {loading && <p className="flex items-center gap-2 text-xs text-muted"><Loader2 size={12} className="animate-spin" /> Drafting from the target's notes…</p>}
          {error && <p className="text-xs text-red-700">{error}</p>}
          {drafts && (
            <div className="space-y-4 text-sm">
              <p className="rounded-lg border border-ember/30 bg-ember/5 px-3 py-2 text-xs leading-relaxed text-ink/80">{drafts.notice}</p>
              {drafts.placeholders.length > 0 && (
                <p className="text-xs text-muted">Fill in before you use: {drafts.placeholders.map((p) => `{{${p}}}`).join(" ")}</p>
              )}

              <div>
                <p className="font-display text-xs font-bold">Call opener</p>
                <div className={block}>{drafts.callOpener}</div>
                {copyBtn("opener", drafts.callOpener)}
              </div>

              <div>
                <p className="font-display text-xs font-bold">Voicemail (a person leaves it)</p>
                <div className={block}>{drafts.voicemail}</div>
                {copyBtn("voicemail", drafts.voicemail)}
              </div>

              <div>
                <p className="font-display text-xs font-bold">Email</p>
                <div className={block}><strong>Subject:</strong> {drafts.email.subject}{"\n\n"}{drafts.email.body}</div>
                {copyBtn("email", `Subject: ${drafts.email.subject}\n\n${drafts.email.body}`)}
              </div>

              <div>
                <p className="font-display text-xs font-bold">If they push back</p>
                <ul className="mt-2 space-y-2">
                  {drafts.objections.map((o) => (
                    <li key={o.say} className="rounded-lg border border-line bg-white px-3 py-2 text-xs">
                      <span className="font-semibold">“{o.say}”</span> → {o.reply}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="font-display text-xs font-bold">Before you contact anyone</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-ink/80">
                  {drafts.checklist.map((c) => <li key={c}>{c}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OutcomeRow({ t, sale }: { t: TargetRecord; sale?: SaleRecord }) {
  const sold = t.status === "sold";
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-lg", sold ? "bg-go text-white" : "bg-paper-2 text-muted")}>
          {sold ? <Check size={14} /> : <ThumbsDown size={13} />}
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold">{t.businessName}</p>
          <p className="truncate text-xs text-muted">{t.outcomeNote || (sold ? "sold" : "declined")}</p>
        </div>
      </div>
      {sale && (
        <p className="shrink-0 text-xs text-muted">
          {money(sale.amount)} sale · <span className="font-display font-bold text-ember">{money(sale.commissionTotal)}</span> yours{sale.paidAt ? " · paid" : " · pending"}
        </p>
      )}
    </div>
  );
}

/* ── the rep queue ─────────────────────────────────────────────────── */

function RepQueue({ user }: { user: { user: string; name: string } }) {
  const [targets, setTargets] = useState<TargetRecord[] | null>(null);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [err, setErr] = useState("");

  const reload = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([listTargets(), listSales()]);
      setTargets(t);
      setSales(s);
      setErr("");
    } catch {
      setErr("Couldn't reach the server — refresh in a minute.");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (err) return <div className="mx-auto max-w-3xl px-5 pt-40 pb-24 text-center text-sm text-muted">{err}</div>;
  if (!targets) {
    return (
      <div className="mx-auto max-w-3xl px-5 pt-40 pb-24 text-center">
        <p className="mlabel flex items-center justify-center gap-2"><Loader2 size={14} className="animate-spin text-ember" /> Loading your queue…</p>
      </div>
    );
  }

  const ready = targets.filter((t) => t.status === "ready");
  const downloaded = targets.filter((t) => t.status === "downloaded");
  const sold = targets.filter((t) => t.status === "sold");
  const declined = targets.filter((t) => t.status === "declined");
  const saleFor = (t: TargetRecord) => sales.find((s) => s.targetId === t.id);

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <MLabel ember>Rep queue</MLabel>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Today's calls, {user.name.split(" ")[0]}.</h1>
          <p className="mt-1 text-sm text-muted">
            {ready.length} ready · {downloaded.length} in your hands · {sold.length} sold · {declined.length} declined.
            Every pulled packet needs an outcome before you clock off.
          </p>
        </div>
        <Link to="/queue/add-target" className="btn-ember !py-2.5 !text-xs">
          <Plus size={13} /> Tonight's targets
        </Link>
      </div>

      {downloaded.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display flex items-center gap-2 text-lg font-extrabold"><Zap size={16} className="text-ember" /> In your hands — call them today</h2>
          <div className="mt-4 space-y-5">
            {downloaded.map((t) => <DownloadedCard key={t.id} t={t} onChanged={reload} />)}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display flex items-center gap-2 text-lg font-extrabold"><TargetIcon size={16} className="text-ember" /> Ready to call</h2>
        <div className="mt-4 space-y-3">
          {ready.map((t) => <ReadyCard key={t.id} t={t} onPulled={reload} />)}
          {ready.length === 0 && (
            <p className="rounded-xl border border-dashed border-line bg-paper-2/50 px-5 py-6 text-center text-sm text-muted">
              Nothing ready right now. Queue businesses in <Link to="/queue/add-target" className="underline decoration-ember underline-offset-2">Tonight's targets</Link> —
              they're researched and built overnight, ready when you log in.
            </p>
          )}
        </div>
      </section>

      {sold.length + declined.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-extrabold">Outcomes logged</h2>
          <div className="mt-4 space-y-2">
            {sold.map((t) => <OutcomeRow key={t.id} t={t} sale={saleFor(t)} />)}
            {declined.map((t) => <OutcomeRow key={t.id} t={t} />)}
          </div>
          <p className="mt-4 text-xs text-muted">
            Commission detail lives in <Link to="/commissions" className="underline decoration-ember underline-offset-2">Commissions</Link>.
          </p>
        </section>
      )}
    </div>
  );
}

/* ── the admin view: any rep's queue + the pipeline controls ──────── */

const STATUS_STYLE: Record<string, string> = {
  ready: "border-ember/40 bg-ember/10 text-ember",
  downloaded: "border-ink bg-ink text-white",
  sold: "border-go/40 bg-go/10 text-go",
  declined: "border-line bg-paper-2 text-muted",
  no_contact: "border-dashed border-line bg-paper-2 text-muted",
  queued: "border-line bg-paper-2 text-muted",
  building: "border-line bg-paper-2 text-muted",
};

function AdminQueue() {
  const [team, setTeam] = useState<{ user: string; name: string; role: string }[]>([]);
  const [rep, setRep] = useState<string>("");
  const [targets, setTargets] = useState<TargetRecord[] | null>(null);
  const [status, setStatus] = useState<PipelineStatus | null>(null);
  const [stats, setStats] = useState<TeamStats[]>([]);
  const [running, setRunning] = useState(false);
  const [flash, setFlash] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const t = await listTeam();
      setTeam(t);
      setRep((r) => r || t.find((x) => x.role === "rep")?.user || t[0]?.user || "");
      if (rep) setTargets(await listTargets(rep));
      setStatus(await pipelineStatus());
      setStats(await teamStats());
    } catch {
      /* offline state handled per-section below */
    }
  }, [rep]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function runNow() {
    setRunning(true);
    setFlash("");
    try {
      const r = await runPipeline();
      setFlash(r.ok ? `Pipeline run: ${r.built ?? 0} built, ${r.rolled ?? 0} rolled to no_contact.` : r.error || "Run failed.");
      await reload();
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <MLabel ember>Admin — every rep's queue</MLabel>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Daily draft pipeline.</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            The scheduled run uses operator-supplied details to create unofficial concept pages and draft pitch notes.
            It does not search the web or verify business facts. Review every claim before outreach; this is separate
            from Sentinel, which has no scheduled customer-site monitoring.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {status?.nextRunAt && (
            <span className="rounded-full border border-line bg-white px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-muted">
              <Clock size={10} className="mr-1 inline" /> next run {new Date(status.nextRunAt).toLocaleString()}
            </span>
          )}
          <button onClick={() => void runNow()} disabled={running} className="btn-ember !py-2.5 !text-xs disabled:opacity-60">
            {running ? <><Loader2 size={13} className="animate-spin" /> Running…</> : <><Play size={13} /> Run the pipeline now</>}
          </button>
        </div>
      </div>

      {flash && <p className="mt-4 rounded-xl border border-go/40 bg-go/10 px-3 py-2 text-sm text-go">{flash}</p>}
      {status?.lastRun && (
        <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-muted">
          Last run {new Date(status.lastRun.at).toLocaleString()} ({status.lastRun.trigger}) — built {status.lastRun.built}, rolled {status.lastRun.rolled} · {status.queued} queued now
        </p>
      )}

      {/* the private capacity signal — never rep-facing */}
      <div className="fm-card mt-8 overflow-x-auto">
        <table className="fm-table w-full min-w-[820px]">
          <thead>
            <tr><th>Rep</th><th>Today</th><th>Ready</th><th>In hand</th><th>Sold (7d)</th><th>Declined (7d)</th><th>Rolled off (7d)</th><th>Worked rate</th><th>All-time volume</th></tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.user}>
                <td className="font-display font-bold">{s.user}</td>
                <td>{s.targetsToday}</td>
                <td>{s.ready}</td>
                <td>{s.downloaded}</td>
                <td className="text-go">{s.sold}</td>
                <td>{s.declined}</td>
                <td className="text-muted">{s.noContact}</td>
                <td>
                  {s.engagement == null ? <span className="text-muted">—</span> : (
                    <span className={cn("font-display font-bold", s.engagement >= 60 ? "text-go" : s.engagement >= 30 ? "text-ember" : "text-red-600")}>{s.engagement}%</span>
                  )}
                </td>
                <td>{money(s.salesVolume)}</td>
              </tr>
            ))}
            {stats.length === 0 && <tr><td colSpan={9} className="py-6 text-center text-muted">No reps yet.</td></tr>}
          </tbody>
        </table>
        <p className="border-t border-line px-4 py-2.5 text-[11px] leading-relaxed text-muted">
          <strong className="text-ink">Rolled off</strong> = hit ready, never got an outcome by the next morning. A private capacity
          signal for sizing realistic daily numbers — not a strike, never shown to the rep, no automated consequence.
        </p>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-2">
        <span className="mlabel">Rep</span>
        {team.filter((m) => m.role === "rep" || m.role === "trainee").map((m) => (
          <button
            key={m.user}
            onClick={async () => { setRep(m.user); setTargets(await listTargets(m.user)); }}
            className={cn(
              "rounded-full border px-4 py-1.5 font-display text-xs font-bold transition-all",
              rep === m.user ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-ink"
            )}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        {(targets || []).map((t) => (
          <div key={t.id} className="rounded-xl border border-line bg-white px-4 py-3">
            <button type="button" onClick={() => setOpen(open === t.id ? null : t.id)} className="flex w-full flex-wrap items-center justify-between gap-3 text-left">
              <span className="flex min-w-0 items-center gap-3">
                <span className={cn("shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest", STATUS_STYLE[t.status] || "border-line")}>{t.status.replace("_", " ")}</span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-sm font-bold">{t.businessName}</span>
                  <span className="block truncate text-xs text-muted">{[t.city, t.industry].filter(Boolean).join(" · ")} · {t.source === "demo" ? "DEMO — do not contact" : t.source === "self_sourced" ? "self-sourced" : "operator-supplied"}</span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-3 text-xs text-muted">
                {t.specSiteUrl && <a href={t.specSiteUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="hover:text-ember">spec site ↗</a>}
                {t.readyAt ? `ready ${new Date(t.readyAt).toLocaleDateString()}` : `queued ${new Date(t.requestedAt).toLocaleDateString()}`}
                <ChevronDown size={14} className={cn("transition-transform", open === t.id && "rotate-180")} />
              </span>
            </button>
            {open === t.id && (
              <div className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-muted">
                <p><strong className="text-ink">Operator notes / draft summary (unverified):</strong> {t.research?.summary || "No draft notes yet."}</p>
                {t.research?.webPresenceNotes && <p className="mt-1"><strong className="text-ink">Web-presence note (unverified):</strong> {t.research.webPresenceNotes}</p>}
                {t.contactInfo && (
                  <p className="mt-1"><strong className="text-ink">Contact:</strong> {[t.contactInfo.owner, t.contactInfo.phone, t.contactInfo.email].filter(Boolean).join(" · ") || "none on file"}</p>
                )}
                {t.pitchNotes && (
                  <details className="mt-2">
                    <summary className="cursor-pointer font-display font-bold text-ink">Pitch notes</summary>
                    <div className="mt-2"><Markdown source={t.pitchNotes} /></div>
                  </details>
                )}
                {t.outcomeNote && <p className="mt-1"><strong className="text-ink">Outcome:</strong> {t.outcomeNote}</p>}
              </div>
            )}
          </div>
        ))}
        {targets && targets.length === 0 && <p className="text-sm text-muted">Nothing in this queue yet.</p>}
        {!targets && <p className="text-sm text-muted">Loading queue…</p>}
      </div>
    </div>
  );
}

export default function Queue() {
  return (
    <PortalGate minTier={2} area="the call queue">
      {(user) => (isAdmin(user.role) ? <AdminQueue /> : <RepQueue user={user} />)}
    </PortalGate>
  );
}

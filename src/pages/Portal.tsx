/* The customer portal — the only page a paying customer ever comes back to.
 *
 * Before this, a customer paid and was dropped back on the studio with
 * nothing to return to: no receipt, no status, no record of the features
 * they picked. Every competitor's customer lives in a dashboard; this is
 * ours.
 *
 * The shape is borrowed deliberately from agency client portals (OnRamp,
 * Client Portal.io, GoHighLevel's client portal): three questions, always
 * in this order — what did I buy, where is it now, what do I do next.
 */

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle, ArrowRight, CheckCircle2, Circle, Clock, FileText,
  Loader2, LockKeyhole, Phone, Search, ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Italic, Reveal, SectionHead } from "../components/ui";
import { SITE } from "../config/site";
import { apiBase } from "../lib/store";
import type { FeaturePick } from "../lib/types";
import { cn } from "../utils/cn";

/* What the order is doing, in the customer's words. `status` comes off the
 * record; the copy is ours so the portal never leaks internal jargon. */
interface Stage { key: string; label: string; blurb: string }

const STAGES: Stage[] = [
  { key: "received", label: "Order received", blurb: "Your build is in the queue and paid for." },
  { key: "brief", label: "Brief confirmed", blurb: "We call you to check the details before anyone writes a word." },
  { key: "building", label: "Building your site", blurb: "The engine drafts it, then a human reads every page." },
  { key: "review", label: "Your review", blurb: "You get the link, make every change yourself in Forge Mode." },
  { key: "live", label: "Live", blurb: "Files delivered, domain pointed, walkthrough done." },
];

/* status → how far along the ladder we are. Unknown statuses stop at the
 * first rung rather than guessing a position the customer wasn't told. */
function stageIndex(status: string): number {
  if (status === "paid") return 3;
  if (status === "demo") return 0;
  return 1;
}

interface Lookup {
  id: string;
  status: string;
  plan: string;
  pages: number;
  templateName: string;
  amount: number;
  buildAmount?: number;
  features: FeaturePick[];
  createdAt: string;
  nextStep?: string;
  businessName: string;
  customerName: string;
  chainRoot?: string;
  manifestId?: string;
}

function money(n: number | undefined): string {
  return `$${Number(n || 0).toLocaleString()}`;
}

export default function Portal() {
  const [id, setId] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Lookup | null>(null);

  /* arriving straight from the confirmation link skips the form */
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const preId = q.get("order");
    const preContact = q.get("contact");
    if (preId && preContact) {
      setId(preId);
      setContact(preContact);
      void run(preId, preContact);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(orderId?: string, who?: string) {
    const a = (orderId ?? id).trim();
    const b = (who ?? contact).trim();
    if (!a || !b) {
      setError("We need both the order number and the email or phone you gave us.");
      return;
    }
    setBusy(true);
    setError("");
    setOrder(null);
    try {
      const r = await fetch(
        `${apiBase()}/api/orders/lookup?id=${encodeURIComponent(a)}&email=${encodeURIComponent(b)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (r.status === 404) {
        setError("No order matches that number and contact. Check the confirmation we sent you, or call us and we'll find it in a second.");
        return;
      }
      if (!r.ok) {
        setError("We couldn't reach the order desk. Try again in a moment, or call " + SITE.phone + ".");
        return;
      }
      setOrder((await r.json()) as Lookup);
    } catch {
      setError("We couldn't reach the order desk. Try again in a moment, or call " + SITE.phone + ".");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run();
  }

  const done = order ? stageIndex(order.status) : -1;
  const addOns = order?.features?.reduce((n, f) => n + (f.price || 0), 0) ?? 0;

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead
        label="Customer portal"
        title={<>Your build, <Italic>where it actually is.</Italic></>}
      >
        No password, no sales funnel. Put in the order number from your confirmation
        plus the email or phone you gave us, and you'll see exactly what we owe you
        and what happens next.
      </SectionHead>

      <Reveal>
        <form onSubmit={onSubmit} className="fm-card mt-8 p-6 md:p-7">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">
                Order number
              </span>
              <input
                className="fm-input font-mono"
                placeholder="FM-A1B2C3"
                value={id}
                onChange={(e) => setId(e.target.value)}
                autoComplete="off"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">
                Email or phone
              </span>
              <input
                className="fm-input"
                placeholder="you@yourbusiness.com"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                autoComplete="off"
              />
            </label>
            <button type="submit" disabled={busy} className={cn("btn-ember mt-auto justify-center !py-3", busy && "opacity-70")}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              Find my order
            </button>
          </div>
          {error && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-ember/40 bg-ember/5 p-3.5 text-xs leading-relaxed text-ink/80">
              <AlertCircle size={15} className="mt-0.5 shrink-0 text-ember" />
              {error}
            </p>
          )}
        </form>
      </Reveal>

      {order && (
        <div className="mt-8 space-y-6">
          {/* ── where is it ── */}
          <Reveal>
            <div className="fm-card p-6 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-5">
                <div>
                  <p className="mlabel ember">Order {order.id}</p>
                  <h2 className="font-display mt-2 text-2xl font-extrabold">
                    {order.businessName || order.customerName || "Your site"}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {order.templateName} · {order.pages} page{order.pages > 1 ? "s" : ""} ·{" "}
                    {order.plan === "membership" ? "Forge Membership" : "one-time build"}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest",
                    order.status === "paid" ? "bg-go/10 text-go" : "bg-ember/10 text-ember"
                  )}
                >
                  {order.status === "paid" ? "Paid" : "In the queue"}
                </span>
              </div>

              <ol className="mt-6 space-y-0">
                {STAGES.map((s, i) => {
                  const reached = i <= done;
                  const current = i === done;
                  return (
                    <li key={s.key} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span
                          className={cn(
                            "grid h-8 w-8 shrink-0 place-items-center rounded-full border-2",
                            reached ? "border-go bg-go text-white" : "border-line bg-white text-muted"
                          )}
                        >
                          {reached ? <CheckCircle2 size={16} /> : <Circle size={12} className="opacity-40" />}
                        </span>
                        {i < STAGES.length - 1 && (
                          <span className={cn("w-0.5 flex-1", i < done ? "bg-go" : "bg-line")} style={{ minHeight: 28 }} />
                        )}
                      </div>
                      <div className={cn("pb-6", i === STAGES.length - 1 && "pb-0")}>
                        <p className={cn("font-display text-sm font-bold", !reached && "text-muted")}>
                          {s.label}
                          {current && (
                            <span className="ml-2 rounded-full bg-ember/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-ember">
                              you are here
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.blurb}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </Reveal>

          {/* ── what you bought ── */}
          <Reveal delay={0.05}>
            <div className="fm-card p-6 md:p-8">
              <p className="mlabel">What you ordered</p>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted">
                    {order.templateName} — {order.pages} page{order.pages > 1 ? "s" : ""}
                  </span>
                  <span className="font-display font-bold">
                    {money(order.buildAmount ?? order.amount)}
                  </span>
                </div>
                {addOns > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted">
                      Feature add-ons ({order.features.filter((f) => f.price).length})
                    </span>
                    <span className="font-display font-bold">{money(addOns)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <span className="font-display font-bold">
                    Total {order.plan === "membership" ? "today" : "paid"}
                  </span>
                  <span className="font-display text-xl font-extrabold text-ember">{money(order.amount)}</span>
                </div>
              </div>

              {order.features.length > 0 && (
                <div className="mt-5 border-t border-line pt-5">
                  <p className="font-display text-sm font-bold">
                    Your feature set — {order.features.length} equipped
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    This is the list the build desk works from. If something's missing or wrong, call us and it's changed before we start.
                  </p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {order.features.map((f) => (
                      <li
                        key={f.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-line bg-paper-2/50 px-3.5 py-2.5"
                      >
                        <span className="min-w-0">
                          <span className="block font-display text-xs font-bold">{f.name}</span>
                          <span className="block text-[10px] text-muted">{f.includedIn || "every build"}</span>
                        </span>
                        <span className={cn("shrink-0 font-display text-xs font-bold", f.price ? "text-ember" : "text-go")}>
                          {f.price ? money(f.price) : "Included"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {order.chainRoot && (
                <p className="mt-5 flex items-center gap-2 border-t border-line pt-4 font-mono text-[10px] uppercase tracking-widest text-muted">
                  <ShieldCheck size={12} className="text-go" />
                  Build proof {order.chainRoot.slice(0, 12)} · manifest {order.manifestId || order.id}
                </p>
              )}
            </div>
          </Reveal>

          {/* ── what happens next ── */}
          <Reveal delay={0.1}>
            <div className="fm-card border-ember/30 bg-ember/5 p-6 md:p-8">
              <p className="mlabel ember flex items-center gap-2">
                <Clock size={12} /> What happens next
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink/80">
                {order.nextStep ||
                  "We call you to confirm the brief, then the build starts. Same day if the price is right."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={SITE.phoneHref} className="btn-ember">
                  <Phone size={15} /> Call {SITE.phone}
                </a>
                <Link to={`/builder?order=${encodeURIComponent(order.id)}`} className="btn-ghost">
                  <FileText size={15} /> Open the builder
                </Link>
              </div>
              <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                <LockKeyhole size={12} className="mt-0.5 shrink-0" />
                This page shows one order and nothing else — no other customers, no staff data,
                no internal notes. If someone can guess your order number they still can't see
                this without the contact detail you gave us.
              </p>
            </div>
          </Reveal>
        </div>
      )}

      {!order && !error && (
        <Reveal delay={0.1}>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, t: "Your files are yours", d: "We hand over the actual site files. No hostage hosting, no forever fee to keep editing." },
              { icon: Clock, t: "24 hours, or we tell you", d: "Every build has a 24-hour turnaround. If it slips you'll hear it from us first." },
              { icon: Phone, t: "A person answers", d: "Any hour. If nobody picks up, we read messages often. Call " + SITE.phone + "." },
            ].map((c) => (
              <div key={c.t} className="fm-card p-5">
                <c.icon size={18} className="text-ember" />
                <p className="font-display mt-3 text-sm font-bold">{c.t}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{c.d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      <p className="mt-12 text-center text-xs text-muted">
        Don't have your order number?{" "}
        <Link to="/contact" className="font-display font-bold text-ember hover:underline">
          Ask us to find it <ArrowRight size={11} className="inline" />
        </Link>
      </p>
    </div>
  );
}

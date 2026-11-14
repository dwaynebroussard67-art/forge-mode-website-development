/* Customer-facing view of the order/request record. It reports only the
 * server status and recorded request details; it does not infer fulfillment,
 * delivery, hosting, or project progress from a payment event. */

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Clock, FileText, Loader2, LockKeyhole, Mail, Search, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Italic, Reveal, SectionHead } from "../components/ui";
import { SITE } from "../config/site";
import { apiBase } from "../lib/store";
import type { FeaturePick } from "../lib/types";
import { cn } from "../utils/cn";

interface StatusMessage { label: string; detail: string; confirmed: boolean }

function statusMessage(status: string): StatusMessage {
  if (status === "paid") return {
    label: "Payment confirmed",
    detail: "A signed Stripe event confirms payment for this order. This does not set project scope, a delivery date, hosting, or completion; contact Forge Mode to agree on next steps.",
    confirmed: true,
  };
  if (status === "pending") return {
    label: "Awaiting Stripe confirmation",
    detail: "A Checkout session was created, but payment is not confirmed in this order record yet. If you completed checkout, refresh shortly or contact Forge Mode.",
    confirmed: false,
  };
  if (status === "processing") return {
    label: "Request processing",
    detail: "The order request is being recorded. Refresh shortly. This status does not confirm payment or a delivery commitment.",
    confirmed: false,
  };
  if (status === "demo") return {
    label: "Request recorded — not paid",
    detail: "Online checkout could not be started, so no payment is confirmed. This record is not an accepted project or delivery commitment; contact Forge Mode to confirm scope and next steps.",
    confirmed: false,
  };
  return {
    label: "Status needs confirmation",
    detail: "The current order status is not recognized. Contact Forge Mode before assuming payment, project approval, or delivery timing.",
    confirmed: false,
  };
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
    if (preId) setId(preId);
    if (preId && preContact) {
      setContact(preContact);
      void run(preId, preContact);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(orderId?: string, who?: string) {
    const a = (orderId ?? id).trim();
    const b = (who ?? contact).trim();
    if (!a || !b) {
      setError("We need both the order number and the email address you used at checkout.");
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
      // A hosting platform can also return a 404 when the API is missing.
      // Only the order desk's explicit JSON response proves there was no match.
      if (r.status === 404) {
        const body = await r.json().catch(() => null);
        if (body?.error === "no-match") {
          setError("No order matches that number and email. Check both details, or contact Forge Mode and tell us the email you used so we can help locate the request.");
        } else {
          setError("We couldn't reach the order desk. Try again in a moment, or email " + SITE.email + ".");
        }
        return;
      }
      if (!r.ok) {
        setError("We couldn't reach the order desk. Try again in a moment, or email " + SITE.email + ".");
        return;
      }
      setOrder((await r.json()) as Lookup);
    } catch {
      setError("We couldn't reach the order desk. Try again in a moment, or email " + SITE.email + ".");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run();
  }

  const paymentState = order ? statusMessage(order.status) : null;
  const addOns = order?.features?.reduce((n, f) => n + (f.price || 0), 0) ?? 0;

  return (
    <div className="mx-auto max-w-4xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead
        label="Customer portal"
        title={<>Order request, <Italic>status and next steps.</Italic></>}
      >
        Enter the order number and email used at checkout to view the status recorded by the order desk and the details submitted. This lookup does not itself confirm payment, project approval, or a delivery date.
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
                placeholder="FM- (32-character order code)"
                value={id}
                onChange={(e) => setId(e.target.value)}
                autoComplete="off"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">
                Email used at checkout
              </span>
              <input
                type="email"
                className="fm-input"
                placeholder="you@example.com"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                autoComplete="email"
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
                    paymentState?.confirmed ? "bg-go/10 text-go" : "bg-amber-100 text-amber-950"
                  )}
                >
                  {paymentState?.label || "Status unavailable"}
                </span>
              </div>

              <div
                className={cn(
                  "mt-6 rounded-xl border p-4",
                  paymentState?.confirmed ? "border-go/40 bg-go/5" : "border-amber-300 bg-amber-50"
                )}
                aria-live="polite"
              >
                <p className="font-display text-sm font-bold">{paymentState?.label || "Status unavailable"}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink/80">{paymentState?.detail}</p>
              </div>
            </div>
          </Reveal>

          {/* ── what you bought ── */}
          <Reveal delay={0.05}>
            <div className="fm-card p-6 md:p-8">
              <p className="mlabel">Build request details</p>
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
                    {order.status === "paid" ? "Total paid" : "Amount requested"}
                  </span>
                  <span className="font-display text-xl font-extrabold text-ember">{money(order.amount)}</span>
                </div>
              </div>

              {order.features.length > 0 && (
                <div className="mt-5 border-t border-line pt-5">
                  <p className="font-display text-sm font-bold">
                    Requested features — {order.features.length} selected
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    These are the feature selections attached to your request. Contact Forge Mode to correct the scope before any work is agreed.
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
                  Build manifest {order.chainRoot.slice(0, 12)} · site {order.manifestId || order.id}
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
                  "We’ll review your brief and confirm scope, delivery timing, and next steps. A delivery date is not set until we agree on it together."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={SITE.contactHref} className="btn-ember">
                  <Mail size={15} /> Email {SITE.email}
                </a>
                <Link to="/builder" className="btn-ghost">
                  <FileText size={15} /> Start a new draft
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
              { icon: ShieldCheck, t: "Files and hosting", d: "The Builder can export draft site files. Project deliverables and any hosting are agreed separately." },
              { icon: Clock, t: "Project-specific timing", d: "We confirm the scope and expected delivery timing with you before work begins." },
              { icon: Mail, t: "Contact Forge Mode", d: "Email " + SITE.email + ". We’ll follow up when available." },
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

import { ArrowRight, BadgeCheck, CreditCard, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { Italic, Reveal, SectionHead } from "../components/ui";
import { SITE, MANUAL_PAY, STRIPE_PAY_LINK, cashAppUrl } from "../config/site";

const totalStep = {
  n: "01",
  title: "Know your total",
  body: "Your Builder checkout shows the exact total — $149 to $749 depending on pages. No account, no signup, no surprise fees.",
  image: "/images/brand-studio.jpg",
  alt: "Your build total, figured before you pay a cent",
};
const confirmStep = {
  n: "03",
  title: "We email to confirm",
  body: "The moment your payment lands, we email to confirm scope and timing. Work starts only after we agree — that's the Forge promise.",
  image: "/images/real/owners-at-counter.jpg",
  alt: "We email to confirm your build right after you pay",
};
const stripeStep = {
  n: "02",
  title: "Pay on Stripe's secure page",
  body: "One tap opens Stripe's own checkout. Type your exact total, pay by card, and use your real email so we can match your payment instantly.",
  image: "/images/brand-ember.jpg",
  alt: "Paying securely through Stripe",
};
const manualStep = {
  n: "02",
  title: "Pay by manual method",
  body: "Send your exact Builder total with your name and order number in the note, then email the screenshot to the address below. Manual payments are matched and confirmed by email before any work starts.",
  image: "/images/brand-ember.jpg",
  alt: "Paying by Cash App, Zelle, or PayPal",
};

export default function Pay() {
  const stripeReady = Boolean(STRIPE_PAY_LINK);
  const steps = stripeReady ? [totalStep, stripeStep, confirmStep] : [totalStep, manualStep, confirmStep];
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead label="Pay for your build" title={<>Three taps. <Italic>Then we start.</Italic></>}>
        {stripeReady
          ? "Pay securely through Stripe. Then we email to confirm your scope and timing — work starts only after we agree."
          : "Online checkout isn't switched on yet. Pay by a manual method below, then we email to confirm your scope and timing — work starts only after we agree."}
      </SectionHead>

      <div className="grid gap-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.n} delay={i * 0.08}>
            <div className="group h-full overflow-hidden rounded-[18px] border border-line bg-white transition-colors hover:border-ember">
              <div className="relative h-40 overflow-hidden">
                <img src={s.image} alt={s.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" onError={(e) => ((e.target as HTMLImageElement).style.visibility = "hidden")} />
                <span className="absolute bottom-2 left-4 font-mono text-3xl font-semibold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]">{s.n}</span>
              </div>
              <div className="p-7 pt-5">
                <h3 className="font-display text-xl font-bold">{s.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{s.body}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-10">
        <div className="rounded-[18px] border border-ember/30 bg-ember/5 px-7 py-8 text-center">
          {STRIPE_PAY_LINK ? (
            <>
              <p className="mlabel ember mx-auto justify-center flex items-center gap-2"><BadgeCheck size={13} /> Secure Stripe checkout</p>
              <h2 className="font-display mx-auto mt-3 max-w-xl text-3xl font-extrabold tracking-tight md:text-4xl">
                Ready? Your total is on your Builder receipt.
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm text-muted">
                Tap below, type your exact total on Stripe's page, and use your real email.
                Don't know your total yet? Build it first — takes two minutes.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-4">
                <a href={STRIPE_PAY_LINK} target="_blank" rel="noreferrer" className="btn-ember">
                  <CreditCard size={16} /> Pay securely with Stripe
                </a>
                <Link to="/builder" className="btn-ghost">
                  Get my total first <ArrowRight size={16} />
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="mlabel ember mx-auto justify-center">Online payment opening soon</p>
              <h2 className="font-display mx-auto mt-3 max-w-xl text-3xl font-extrabold tracking-tight md:text-4xl">
                Email — we'll take it from there.
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm text-muted">
                Online payment isn't switched on yet. Email {SITE.email} and we'll confirm
                your total and get your build moving today.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-4">
                <a href={SITE.contactHref} className="btn-ember">
                  <Mail size={16} /> {SITE.email}
                </a>
                <Link to="/builder" className="btn-ghost">
                  Start your build <ArrowRight size={16} />
                </Link>
              </div>
            </>
          )}
        </div>
      </Reveal>

      {(MANUAL_PAY.cashapp || MANUAL_PAY.zelle || MANUAL_PAY.paypal) && (
        <Reveal className="mt-8">
          <div className="rounded-[18px] border border-line bg-white px-7 py-8">
            <p className="mlabel ember">No card? No problem</p>
            <h2 className="font-display mt-3 text-2xl font-extrabold tracking-tight md:text-3xl">
              Pay straight from your phone.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Send your exact Builder total with your name and order number (from your Builder receipt, if you have one) in the note, then email the screenshot to {SITE.email}. We match the payment to you before any work starts — manual payments don't create an online order or receipt by themselves, so the email is what locks in your scope.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {MANUAL_PAY.cashapp && (
                <a href={cashAppUrl(MANUAL_PAY.cashapp)} target="_blank" rel="noreferrer" className="btn-ember">
                  <CreditCard size={16} /> Cash App {MANUAL_PAY.cashapp}
                </a>
              )}
              {MANUAL_PAY.paypal && (
                <a href={MANUAL_PAY.paypal} target="_blank" rel="noreferrer" className="btn-ghost">
                  PayPal — send your total <ArrowRight size={16} />
                </a>
              )}
            </div>
            {MANUAL_PAY.zelle && (
              <p className="mt-4 rounded-xl bg-paper-2 px-5 py-4 text-sm">
                <strong>Zelle:</strong> send your total to <strong>{MANUAL_PAY.zelle}</strong> from
                your bank app, name and order number in the memo.
              </p>
            )}
          </div>
        </Reveal>
      )}

      <Reveal className="mt-8">
        <p className="text-center text-xs leading-relaxed text-muted">
          Online card payments, when available, are processed by Stripe; manual payments are confirmed
          after funds arrive. Work starts only after scope, payment, and timing are confirmed together.
          Questions? Email {SITE.email}.
        </p>
      </Reveal>
    </div>
  );
}

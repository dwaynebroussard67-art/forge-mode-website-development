import { ArrowRight, BadgeCheck, CreditCard, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { Italic, Reveal, SectionHead } from "../components/ui";
import { SITE, STRIPE_PAY_LINK } from "../config/site";

const steps = [
  {
    n: "01",
    title: "Know your total",
    body: "Your Builder checkout shows the exact total — $149 to $749 depending on pages. No account, no signup, no surprise fees.",
    image: "/images/brand-studio.jpg",
    alt: "Your build total, figured before you pay a cent",
  },
  {
    n: "02",
    title: "Pay on Stripe's secure page",
    body: "One tap opens Stripe's own checkout. Type your exact total, pay by card, and use your real email so we can match your payment instantly.",
    image: "/images/brand-ember.jpg",
    alt: "Paying securely through Stripe",
  },
  {
    n: "03",
    title: "We call to confirm",
    body: "The moment your payment lands, we call or text to confirm scope and timing. Work starts only after we agree — that's the Forge promise.",
    image: "/images/real/owners-at-counter.jpg",
    alt: "We call to confirm your build right after you pay",
  },
];

export default function Pay() {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead label="Pay for your build" title={<>Three taps. <Italic>Then we start.</Italic></>}>
        Pay securely through Stripe. Then we call to confirm your scope and timing — work starts only after we agree.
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
                Call or text — we'll take it from there.
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm text-muted">
                Online payment isn't switched on yet. Call or text {SITE.phone} and we'll confirm
                your total and get your build moving today.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-4">
                <a href={SITE.phoneHref} className="btn-ember">
                  <Phone size={16} /> {SITE.phone}
                </a>
                <Link to="/builder" className="btn-ghost">
                  Start your build <ArrowRight size={16} />
                </Link>
              </div>
            </>
          )}
        </div>
      </Reveal>

      <Reveal className="mt-8">
        <p className="text-center text-xs leading-relaxed text-muted">
          Payments are processed by Stripe. Work starts only after scope, payment, and timing are
          confirmed together. Questions? Call or text {SITE.phone}.
        </p>
      </Reveal>
    </div>
  );
}

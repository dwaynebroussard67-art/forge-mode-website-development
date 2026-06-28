import { Link } from 'react-router-dom';
import {
  Flame, Zap, Shield, Clock, CheckCircle, Phone, Mail, MapPin, ArrowRight, Star, X
} from 'lucide-react';

const painPoints = [
  "AI builders steal your ideas then slam the door in your face.",
  "The paywall hits and you're stuck — never getting what you paid for.",
  "It's never right. You keep going back. Nothing changes.",
  "They lock you on their infrastructure. Your site? Their hostage.",
  "Same story, over and over. Your dream site? Still offline.",
];

const promises = [
  { icon: <Clock className="w-8 h-8" />, title: "Built in 24 Hours", desc: "Call us at 3AM. We'll be awake. Your site goes live within 24 hours depending on scale." },
  { icon: <CheckCircle className="w-8 h-8" />, title: "Exactly What You Want", desc: "Not close. Not almost. EXACTLY. You describe it, we build it. No guessing, no compromises." },
  { icon: <Shield className="w-8 h-8" />, title: "Free Forever Hosting", desc: "We walk you through getting it online for free. You only pay for the build. Not forever fees." },
  { icon: <Zap className="w-8 h-8" />, title: "No Domain? No Problem", desc: "Don't know how to get a domain? We'll walk through the whole process. Step by step. Side by side." },
];

const testimonials = [
  { name: "Marcus T.", business: "MT Auto Detailing", stars: 5, text: "I spent $400 on two AI builders and got nothing I wanted. Forge Mode delivered in 18 hours. Exactly what I described. Period." },
  { name: "Destiny R.", business: "Crown & Curl Salon", stars: 5, text: "Called them at midnight on a Friday. Website was live by Sunday afternoon. These people are different. Real different." },
  { name: "Jerome L.", business: "Bayou Grill", stars: 5, text: "The paywall trap is REAL. Forge Mode told me the price upfront and delivered. No games. No surprises." },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* ── HERO ── */}
      <section
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
        style={{
          backgroundImage: `url('/images/hero-bg.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 hero-overlay" />
        
        {/* Animated sparks */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 rounded-full bg-yellow-400"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animation: `spark ${1.5 + Math.random() * 2}s ${Math.random() * 2}s infinite`,
                opacity: 0,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 tag-gold px-4 py-2 rounded-full text-sm tracking-widest mb-8">
            <Flame className="w-4 h-4" />
            ABBEVILLE, LOUISIANA — AVAILABLE 24/7
          </div>

          {/* Main Headline */}
          <h1 className="font-bebas text-7xl sm:text-9xl tracking-widest leading-none mb-4">
            <span className="text-gold-gradient glow-text-gold">FORGE</span>
            <br />
            <span className="text-white">MODE</span>
          </h1>

          <div className="font-bebas text-2xl sm:text-4xl tracking-widest text-red-500 mb-6">
            INCORPORATED
          </div>

          {/* Slogan */}
          <div className="forge-divider max-w-md mx-auto mb-6" />
          <p className="font-rajdhani text-xl sm:text-3xl font-600 tracking-widest text-yellow-300 mb-6 uppercase">
            "If the price is right, we'll start tonight."
          </p>
          <div className="forge-divider max-w-md mx-auto mb-10" />

          <p className="text-gray-300 text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Stop letting AI builders drain your wallet, steal your ideas, and deliver <em>nothing</em>.
            We build your website in <strong className="text-yellow-400">24 hours</strong> — exactly like you want it,
            online forever, for free hosting.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/templates"
              className="btn-gold px-10 py-4 rounded-xl text-lg uppercase tracking-widest font-rajdhani font-700 flex items-center gap-2"
            >
              Pick Your Template
              <ArrowRight className="w-5 h-5" />
            </Link>
            <a
              href="tel:3372964793"
              className="btn-red px-10 py-4 rounded-xl text-lg uppercase tracking-widest font-rajdhani font-700 flex items-center gap-2"
            >
              <Phone className="w-5 h-5" />
              Call Now — (337) 296-4793
            </a>
          </div>

          <p className="mt-6 text-gray-500 font-rajdhani text-sm tracking-widest">
            📍 Abbeville, Louisiana &nbsp;·&nbsp; forgemodeincorporated@gmail.com
          </p>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 float-anim">
          <div className="w-6 h-10 border-2 border-yellow-600/50 rounded-full flex justify-center pt-2">
            <div className="w-1 h-3 bg-yellow-500 rounded-full" />
          </div>
        </div>
      </section>

      {/* ── PAIN POINTS ── */}
      <section className="section-charcoal py-20">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <span className="tag-gold px-4 py-1 rounded-full text-xs tracking-widest">SOUND FAMILIAR?</span>
            <h2 className="font-bebas text-5xl sm:text-7xl tracking-widest text-white mt-4">
              TIRED OF THE <span className="text-red-500">SAME OLD STORY?</span>
            </h2>
          </div>

          <div className="space-y-4">
            {painPoints.map((point, i) => (
              <div
                key={i}
                className="flex items-start gap-4 forge-card p-5 rounded-xl"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-900/40 border border-red-800/50 flex items-center justify-center">
                  <X className="w-4 h-4 text-red-500" />
                </div>
                <p className="text-gray-300 font-rajdhani text-lg tracking-wide leading-snug">{point}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <p className="font-bebas text-4xl sm:text-6xl text-yellow-400 tracking-widest">
              FORGE MODE IS DIFFERENT.
            </p>
          </div>
        </div>
      </section>

      {/* ── PROMISES / WHY US ── */}
      <section className="section-dark py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-14">
            <span className="tag-gold px-4 py-1 rounded-full text-xs tracking-widest">OUR PROMISE</span>
            <h2 className="font-bebas text-5xl sm:text-7xl tracking-widest text-white mt-4">
              WHAT YOU <span className="text-gold-gradient">ACTUALLY</span> GET
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {promises.map((p, i) => (
              <div key={i} className="forge-card p-8 rounded-2xl">
                <div className="text-yellow-400 mb-4">{p.icon}</div>
                <h3 className="font-rajdhani font-700 text-2xl text-white tracking-wide mb-2">{p.title}</h3>
                <p className="text-gray-400 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="section-charcoal py-20">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-14">
            <span className="tag-gold px-4 py-1 rounded-full text-xs tracking-widest">THE PROCESS</span>
            <h2 className="font-bebas text-5xl sm:text-7xl tracking-widest text-white mt-4">
              HOW IT <span className="text-red-500">WORKS</span>
            </h2>
          </div>

          <div className="relative">
            <div className="absolute left-8 top-0 bottom-0 w-px bg-gradient-to-b from-yellow-600 via-red-800 to-transparent hidden md:block" />
            <div className="space-y-10">
              {[
                { step: "01", title: "Pick a Template", desc: "Browse our collection of templates. Each has a price tag and a clear description of what's included. No surprises." },
                { step: "02", title: "Fill Out Your Info Card", desc: "Tell us your business name, vibe, slogan, images you want — everything we need to build YOUR site, not a generic one." },
                { step: "03", title: "Save & Pay", desc: "Hit save, enter your payment via Stripe. Secure. Simple. One-time. That's all you pay — ever." },
                { step: "04", title: "We Build in 24 Hours", desc: "We get to work immediately. Need to talk at 3AM? We're there. Your site gets built exactly how you described it." },
                { step: "05", title: "Online Forever. Free.", desc: "We walk you through getting it live. Don't have a domain? We'll handle that too. Your site stays up. For free. Period." },
              ].map((item, i) => (
                <div key={i} className="flex gap-8 items-start relative">
                  <div className="flex-shrink-0 w-16 h-16 rounded-full bg-gradient-to-br from-yellow-600 to-red-900 flex items-center justify-center font-bebas text-2xl text-white glow-gold z-10">
                    {item.step}
                  </div>
                  <div className="pt-3">
                    <h3 className="font-rajdhani font-700 text-2xl text-yellow-400 tracking-wide mb-1">{item.title}</h3>
                    <p className="text-gray-400 leading-relaxed max-w-xl">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="section-dark py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-14">
            <span className="tag-gold px-4 py-1 rounded-full text-xs tracking-widest">REAL CLIENTS</span>
            <h2 className="font-bebas text-5xl sm:text-7xl tracking-widest text-white mt-4">
              WHAT THEY <span className="text-gold-gradient">SAY</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <div key={i} className="forge-card p-7 rounded-2xl">
                <div className="flex gap-1 mb-4">
                  {[...Array(t.stars)].map((_, s) => (
                    <Star key={s} className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                  ))}
                </div>
                <p className="text-gray-300 leading-relaxed mb-5 italic">"{t.text}"</p>
                <div>
                  <p className="font-rajdhani font-700 text-white tracking-wide">{t.name}</p>
                  <p className="text-yellow-600 text-sm font-rajdhani">{t.business}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="relative py-24 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, #0A0A0A 0%, #1a0000 50%, #0A0A0A 100%)',
          }}
        />
        <div className="absolute inset-0" style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 50px, rgba(212,175,55,0.03) 50px, rgba(212,175,55,0.03) 51px), repeating-linear-gradient(90deg, transparent, transparent 50px, rgba(212,175,55,0.03) 50px, rgba(212,175,55,0.03) 51px)'
        }} />
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
          <div className="font-bebas text-6xl sm:text-8xl tracking-widest text-white mb-4">
            READY TO <span className="text-gold-gradient">BUILD?</span>
          </div>
          <p className="text-gray-300 text-xl mb-10 font-rajdhani tracking-wide max-w-2xl mx-auto">
            Call us right now. Text us at 3AM. Email us on Sunday. We are always on.
            Your website will be live within 24 hours.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/templates"
              className="btn-gold px-12 py-5 rounded-xl text-xl uppercase tracking-widest font-rajdhani font-700 flex items-center justify-center gap-2"
            >
              <Flame className="w-6 h-6" />
              Start Your Build Now
            </Link>
            <a
              href="tel:3372964793"
              className="btn-red px-12 py-5 rounded-xl text-xl uppercase tracking-widest font-rajdhani font-700 flex items-center justify-center gap-2"
            >
              <Phone className="w-6 h-6" />
              (337) 296-4793
            </a>
          </div>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center items-center text-gray-500 font-rajdhani tracking-wider text-sm">
            <span className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-yellow-700" />
              forgemodeincorporated@gmail.com
            </span>
            <span className="hidden sm:block">·</span>
            <span className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-yellow-700" />
              Abbeville, Louisiana
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

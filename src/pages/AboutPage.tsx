import { Link } from 'react-router-dom';
import {
  Flame, Phone, Mail, MapPin, Clock, ArrowRight, Shield, Zap, Heart, Code
} from 'lucide-react';

const values = [
  {
    icon: <Clock className="w-7 h-7" />,
    title: "24-Hour Turnaround",
    desc: "We don't sleep on your dream. You send us the order, we start immediately. Day or night, we're working."
  },
  {
    icon: <Shield className="w-7 h-7" />,
    title: "No Paywalls. Ever.",
    desc: "You pay for the build. That's it. No monthly subscriptions. No upgrade walls. No ransom for your own website."
  },
  {
    icon: <Zap className="w-7 h-7" />,
    title: "Real Human Support",
    desc: "Call us at 3 in the morning. Seriously. We'll be online. Real people who actually care about your business."
  },
  {
    icon: <Heart className="w-7 h-7" />,
    title: "Your Vision, Not Ours",
    desc: "We're not here to push a template on you. We're here to bring YOUR vision to life — exactly as you described."
  },
  {
    icon: <Code className="w-7 h-7" />,
    title: "Free Hosting Forever",
    desc: "Once your site is built and you know how to manage it, it stays online for free. We'll walk you through every step."
  },
  {
    icon: <Flame className="w-7 h-7" />,
    title: "Built With Fire",
    desc: "Forge Mode doesn't do halfway. Every site is crafted with intensity, precision, and the kind of passion that shows."
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen pt-24">
      {/* ── HERO ── */}
      <section className="section-dark py-20">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <span className="tag-gold px-4 py-1 rounded-full text-xs tracking-widest">WHO WE ARE</span>
          <h1 className="font-bebas text-6xl sm:text-9xl tracking-widest text-white mt-6">
            ABOUT <span className="text-gold-gradient">FORGE MODE</span>
          </h1>
          <div className="forge-divider max-w-sm mx-auto my-6" />
          <p className="font-bebas text-3xl text-red-500 tracking-widest">
            "IF THE PRICE IS RIGHT, WE'LL START TONIGHT."
          </p>
        </div>
      </section>

      {/* ── STORY ── */}
      <section className="section-charcoal py-20">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="font-bebas text-5xl sm:text-6xl tracking-widest text-white mb-6">
                WE BUILT THIS <span className="text-yellow-400">FOR YOU.</span>
              </h2>
              <div className="space-y-5 text-gray-400 leading-relaxed text-lg">
                <p>
                  We watched it happen over and over again. Good people with great ideas sitting down at
                  AI web builders — Wix, Squarespace, some flashy new "build in minutes" tool —
                  and getting absolutely robbed.
                </p>
                <p>
                  They take your money. They take your ideas. They show you something
                  <span className="text-red-400 font-semibold"> almost</span> right. Then the paywall hits.
                  So you pay again. And it's <span className="text-red-400 font-semibold">still</span> not right.
                  Then you're locked into their infrastructure, and your site?
                  It never actually makes it online the way you wanted it.
                </p>
                <p>
                  <span className="text-yellow-400 font-semibold">That's why Forge Mode exists.</span>
                </p>
                <p>
                  We're based out of Abbeville, Louisiana and we are available around the clock.
                  Call us at 3 in the morning. Seriously — we'll be online. Tell us what you want,
                  and we'll start building <span className="text-yellow-400">tonight.</span>
                </p>
                <p>
                  No paywalls. No games. No "almost." Just your website, online, within 24 hours,
                  exactly like you described it — hosted for <span className="text-yellow-400">free, forever.</span>
                </p>
              </div>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { num: "24", label: "Hour Turnaround", suffix: "hrs" },
                { num: "100", label: "Client Satisfaction", suffix: "%" },
                { num: "$0", label: "Monthly Hosting Fees", suffix: "" },
                { num: "24/7", label: "Support Available", suffix: "" },
              ].map((stat, i) => (
                <div key={i} className="forge-card p-6 rounded-2xl text-center">
                  <div className="font-bebas text-5xl text-gold-gradient tracking-widest">
                    {stat.num}
                    <span className="text-3xl">{stat.suffix}</span>
                  </div>
                  <p className="text-gray-400 text-sm font-rajdhani tracking-wide mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── VALUES ── */}
      <section className="section-dark py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-14">
            <span className="tag-gold px-4 py-1 rounded-full text-xs tracking-widest">OUR VALUES</span>
            <h2 className="font-bebas text-5xl sm:text-7xl tracking-widest text-white mt-4">
              WHAT WE <span className="text-red-500">STAND FOR</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {values.map((v, i) => (
              <div key={i} className="forge-card p-8 rounded-2xl">
                <div className="text-yellow-400 mb-4">{v.icon}</div>
                <h3 className="font-rajdhani font-700 text-xl text-white tracking-wide mb-2">{v.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTACT INFO ── */}
      <section className="section-charcoal py-20">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <span className="tag-gold px-4 py-1 rounded-full text-xs tracking-widest">REACH US</span>
            <h2 className="font-bebas text-5xl sm:text-7xl tracking-widest text-white mt-4">
              WE'RE <span className="text-yellow-400">ALWAYS ON.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: <Phone className="w-6 h-6" />, label: "Phone", value: "(337) 296-4793", href: "tel:3372964793" },
              { icon: <Mail className="w-6 h-6" />, label: "Email", value: "forgemodeincorporated@gmail.com", href: "mailto:forgemodeincorporated@gmail.com" },
              { icon: <MapPin className="w-6 h-6" />, label: "Location", value: "Abbeville, Louisiana", href: null },
              { icon: <Clock className="w-6 h-6" />, label: "Hours", value: "24/7 — Call Anytime", href: null },
            ].map((contact, i) => (
              <div key={i} className="forge-card p-6 rounded-xl text-center">
                <div className="text-yellow-400 flex justify-center mb-3">{contact.icon}</div>
                <p className="text-gray-500 text-xs font-rajdhani tracking-widest uppercase mb-1">{contact.label}</p>
                {contact.href ? (
                  <a href={contact.href} className="text-gray-300 hover:text-yellow-400 transition-colors text-sm font-rajdhani break-all">
                    {contact.value}
                  </a>
                ) : (
                  <p className="text-gray-300 text-sm font-rajdhani">{contact.value}</p>
                )}
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              to="/templates"
              className="btn-gold inline-flex items-center gap-3 px-10 py-5 rounded-xl text-xl uppercase tracking-widest font-rajdhani font-700"
            >
              <Flame className="w-6 h-6" />
              Let's Build Your Site
              <ArrowRight className="w-6 h-6" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

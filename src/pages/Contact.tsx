import { Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Italic, MLabel, SectionHead } from "../components/ui";
import { SITE } from "../config/site";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", message: "" });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Website inquiry from ${form.name}`);
    const bodyTxt = encodeURIComponent(`${form.message}\n\n— ${form.name}, ${form.phone}`);
    window.location.href = `mailto:${SITE.email}?subject=${subject}&body=${bodyTxt}`;
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-5 pb-24 pt-32 md:px-8 md:pt-40">
      <SectionHead label="Contact" title={<>A human answers. <Italic>That's the whole page.</Italic></>}>
        Call, write, or send the form — whatever's easiest. We check messages often, and nights are fine.
      </SectionHead>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          {[
            { icon: <Phone size={18} />, t: SITE.phone, d: "Call or text, any hour. 3 AM included.", href: SITE.phoneHref },
            { icon: <Mail size={18} />, t: SITE.email, d: "Our direct line in writing. We reply fast.", href: `mailto:${SITE.email}` },
            { icon: <MapPin size={18} />, t: SITE.city, d: "Proudly local. We build everywhere the internet reaches.", href: undefined },
            { icon: <Clock size={18} />, t: "Always, within reason", d: "If we miss the call, we check messages often.", href: undefined },
          ].map((c) => (
            <div key={c.t} className="fm-card flex items-start gap-4 p-6">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-ember">{c.icon}</span>
              <div>
                {c.href ? (
                  <a href={c.href} className="font-display text-lg font-bold hover:text-ember">{c.t}</a>
                ) : (
                  <p className="font-display text-lg font-bold">{c.t}</p>
                )}
                <p className="mt-1 text-sm text-muted">{c.d}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="fm-card space-y-5 p-8">
          <MLabel>Tell us about your business</MLabel>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-muted">Your name</span>
              <input className="fm-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Coco" />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-muted">Phone</span>
              <input className="fm-input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(337) 555-0142" />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-muted">What are we building?</span>
            <textarea className="fm-input" rows={6} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="I run a barbershop. I need something that looks like my shop feels…" />
          </label>
          <button className="btn-ember w-full justify-center" type="submit">
            <Send size={16} /> Send it
          </button>
          {sent && (
            <p className="text-center text-sm text-go">
              Your email app should be open — hit send and we'll get it. Or just call: {SITE.phone}.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

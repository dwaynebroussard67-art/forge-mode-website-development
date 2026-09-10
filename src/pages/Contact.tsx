import { Check, Clock, Copy, Mail, MapPin, Phone, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Italic, MLabel, SectionHead } from "../components/ui";
import { SITE } from "../config/site";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", message: "" });

  const subject = () => `Website inquiry from ${form.name || "a future neighbor"}`;
  const bodyTxt = () => `${form.message}\n\n— ${form.name}, ${form.phone}`;
  const mailtoHref = () =>
    `mailto:${SITE.email}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(bodyTxt())}`;
  /* Web mail — works even on a machine with no mail app installed, which is
   * exactly where a bare mailto: link looks like a dead button. */
  const gmailHref = () =>
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SITE.email)}` +
    `&su=${encodeURIComponent(subject())}&body=${encodeURIComponent(bodyTxt())}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    /* Try the mail app first; the panel below is the guaranteed path. */
    const a = document.createElement("a");
    a.href = mailtoHref();
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setSent(true);
  };

  async function copyIt() {
    const text = `To: ${SITE.email}\nSubject: ${subject()}\n\n${bodyTxt()}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* ignore */
      }
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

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
            <div className="rounded-2xl border border-go/40 bg-go/5 p-5">
              <p className="mlabel flex items-center gap-2 text-go">
                <Check size={13} /> Ready to send
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                If your mail app popped open, just hit send there. No mail app? Use either
                button below — the message is already written for you.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={mailtoHref()} className="btn-ember !px-4 !py-2 !text-xs">
                  <Mail size={13} /> Open mail app
                </a>
                <a href={gmailHref()} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-4 !py-2 !text-xs">
                  <Send size={13} /> Send in Gmail
                </a>
                <button type="button" onClick={copyIt} className="btn-ghost !px-4 !py-2 !text-xs">
                  <Copy size={13} /> {copied ? "Copied" : "Copy message"}
                </button>
                <a href={SITE.phoneHref} className="btn-ghost !px-4 !py-2 !text-xs">
                  <Phone size={13} /> {SITE.phone}
                </a>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

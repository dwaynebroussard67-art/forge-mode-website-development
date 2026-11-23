import { Clock, Handshake, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Italic, MLabel, Reveal, SectionHead } from "../components/ui";
import { SITE } from "../config/site";

const boxes = [
  { t: "Independent businesses", d: "A straightforward website for a local shop, trade, or service business." },
  { t: "Clear project scope", d: "Agree on the pages, price, and timing before work begins." },
  { t: "Files you can keep", d: "Download the exported site and choose a hosting provider that fits your needs." },
];

export default function About() {
  return (
    <div className="pt-32 md:pt-40">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHead label="Our approach" title={<>Clear scope. Useful sites. <Italic>Files you can keep.</Italic></>}>
          Forge Mode Development is a website studio in {SITE.city}, Louisiana. We focus on the work,
          the agreed price, and a clear handoff—not blanket promises about timing or search results.
        </SectionHead>

        <div className="grid gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="space-y-5 text-base leading-relaxed text-ink/80">
              <p>
                Website projects differ in scope, ongoing costs, and file ownership. We built Forge
                Mode Development in {SITE.city} to offer a clear project price, a practical build
                preview, and downloadable files you can keep. Compare the deliverables and hosting
                terms before choosing any provider; no single plan is right for every business.
              </p>
              <p>
                We review each brief and confirm scope and delivery timing for that project before
                work begins. “If the price is right, we start tonight” is our slogan, not a blanket
                same-day or 24-hour service guarantee. Email is our only contact channel; we reply as soon as we can, and we'll follow up when we're available.
              </p>
              <p>
                Forge Mode lets you edit text and selected styling in the builder, then export site
                files and a build manifest. The manifest uses non-cryptographic checksums; it does
                not verify who authored the site or whether its business claims are accurate.
                Hosting and domain arrangements are separate from the exported files.
              </p>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { icon: <Clock size={18} />, t: "Project-specific timing", d: "Scope and delivery timing are confirmed before work begins." },
                { icon: <Handshake size={18} />, t: "Direct contact", d: "Email-only contact; we reply as soon as we can." },
                { icon: <ShieldCheck size={18} />, t: "You keep the files", d: "Download your export and choose where to host it." },
              ].map((v) => (
                <div key={v.t} className="fm-card p-5">
                  <span className="text-ember">{v.icon}</span>
                  <p className="font-display mt-3 text-sm font-bold">{v.t}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{v.d}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="overflow-hidden rounded-[18px] border border-line">
              <img src="/images/real/team-meeting.jpg" alt="The Forge Mode team at work" className="h-72 w-full object-cover" />
              <div className="bg-white p-7">
                <MLabel>Who we build for</MLabel>
                <p className="mt-3 text-sm text-muted">
                  We work with independent businesses that want a clear, practical web presence.
                  Any speculative demo is unofficial; its facts and example copy must be reviewed
                  by the business before publication.
                </p>
                <ul className="mt-5 space-y-4">
                  {boxes.map((b, i) => (
                    <li key={b.t} className="flex gap-4">
                      <span className="idx mt-0.5">{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <p className="font-display text-sm font-bold">{b.t}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{b.d}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <Link to="/playbook" className="btn-ghost mt-6 !py-2.5 !text-xs">
                  Read the staff playbook
                </Link>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="my-24 grid gap-5 md:grid-cols-3 md:my-32">
          {[
            { img: "/images/brand-studio.jpg", cap: "The Forge Mode studio." },
            { img: "/images/brand-craft.jpg", cap: "Measured twice. Built to the brief." },
            { img: "/images/real/team-collab.jpg", cap: "Planning the next project." },
          ].map((g) => (
            <figure key={g.cap} className="fm-card overflow-hidden">
              <img src={g.img} alt={g.cap} className="h-56 w-full object-cover" />
              <figcaption className="p-4 text-xs text-muted">{g.cap}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

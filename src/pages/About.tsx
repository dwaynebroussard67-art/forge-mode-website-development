import { Clock, Handshake, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Italic, MLabel, Reveal, SectionHead } from "../components/ui";
import { SITE } from "../config/site";

const boxes = [
  { t: "Privately owned", d: "Not a chain, not a franchise. Somebody's name is on the door." },
  { t: "Established 5+ years", d: "Still here because they're good. A few exceptions, but proven success is the rule." },
  { t: "Invisible online", d: "A tired Facebook page at best. Great business, zero web presence. That's the gap we close." },
];

export default function About() {
  return (
    <div className="pt-32 md:pt-40">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <SectionHead label="Our story" title={<>We got tired of watching good people <Italic>get played.</Italic></>}>
          Forge Mode Incorporated started with one observation: the two options small businesses
          had were both traps.
        </SectionHead>

        <div className="grid gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="space-y-5 text-base leading-relaxed text-ink/80">
              <p>
                Option one: the big builders. Hundreds of thousands of dollars, months of waiting,
                and forever enslaved — every tiny change costs another invoice. Option two: the AI
                builders. “Tell us a sentence and we'll build it!” Then it's never right, and the
                second it starts getting right, the paywall slams down and they take your idea with them.
              </p>
              <p>
                So we built the third option out of {SITE.city}. Fast, human, and honest. Call us at
                3 in the morning — somebody answers. If we miss, we check our messages often.
                We guarantee 24-hour builds: any website you want, within reason, online in a day.
                Want a ten-page dynamic site overnight? That's a price conversation. But if the price
                is right, we start tonight.
              </p>
              <p>
                And because your website should belong to you, every build ships with{" "}
                <strong>Forge Mode</strong> — our universal editor that lets you change anything on
                any page. Buy it once, or join the membership. Either way: your files, your business,
                your name on the door.
              </p>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { icon: <Clock size={18} />, t: "24-hour builds", d: "Guaranteed turnaround, scaled to size." },
                { icon: <Handshake size={18} />, t: "Humans answer", d: "A person, not a ticket queue." },
                { icon: <ShieldCheck size={18} />, t: "You own it", d: "Files extracted, no hostage hosting." },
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
                <MLabel>Who we hunt for</MLabel>
                <p className="mt-3 text-sm text-muted">
                  Every morning our team researches businesses that check all three boxes — they're
                  the ones who need us most.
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
            { img: "/images/brand-studio.jpg", cap: "The build floor, most nights." },
            { img: "/images/brand-craft.jpg", cap: "Measured twice. Shipped in 24." },
            { img: "/images/real/team-collab.jpg", cap: "Research hour, every morning." },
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

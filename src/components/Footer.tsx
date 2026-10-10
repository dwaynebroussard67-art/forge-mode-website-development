import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { SITE } from "../config/site";

export default function Footer() {
  return (
    <footer className="grain relative overflow-hidden bg-ink text-white">
      <div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="mlabel on-dark">Forge Mode Development</p>
            <p className="font-display mt-4 text-4xl md:text-6xl font-extrabold tracking-tight leading-none">
              FORGE<span className="text-ember">MODE</span>
            </p>
            <p className="font-serifit mt-5 max-w-sm text-lg italic text-white/70">
              “{SITE.slogan}”
            </p>
            <p className="mlabel on-dark mt-8">{SITE.city} — available 24/7</p>
          </div>

          <div className="space-y-3 text-sm">
            <p className="mlabel on-dark mb-4">Explore</p>
            {[
              ["/templates", "Template gallery"],
              ["/builder", "Build your site"],
              ["/sentinel", "Forge Sentinel"],
              ["/pricing", "Pricing"],
              ["/portal", "Customer portal"],
              ["/about", "Our story"],
              ["/careers", "Hiring — worldwide, in your language"],
              ["/keep-the-lights-on", "Keep the Lights On"],
              ["/sponsors", "Open letter to the candy industry"],
    ["/gallery", "Picture library — every photo, unnamed"],
              ["/playbook", "Staff playbook"],
              ["/admin", "Staff portal"],
            ].map(([to, label]) => (
              <Link key={to} to={to} className="group flex items-center gap-1 text-white/75 hover:text-ember transition-colors">
                {label}
                <ArrowUpRight size={13} className="opacity-0 transition-opacity group-hover:opacity-100" />
              </Link>
            ))}
          </div>

          <div className="space-y-4 text-sm">
            <p className="mlabel on-dark mb-4">Talk to a human</p>
            <a href={SITE.phoneHref} className="flex items-center gap-2 text-white/85 hover:text-ember">
              <Phone size={15} /> {SITE.phone}
            </a>
            <a href={`mailto:${SITE.email}`} className="flex items-center gap-2 break-all text-white/85 hover:text-ember">
              <Mail size={15} /> {SITE.email}
            </a>
            <p className="pt-2 text-xs leading-relaxed text-white/80">
              Call or text us; if we miss you, leave a message and we will follow up when available. Project timing is confirmed individually.
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-line-dark pt-6 text-xs text-white/75 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {SITE.legalName}. Built by hand in Louisiana.</p>
          <p>Photography: Pexels contributors & Forge Mode studio.</p>
        </div>
      </div>
    </footer>
  );
}

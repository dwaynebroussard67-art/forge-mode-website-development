import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import "./KeepTheLightsOn.css";

export default function KeepTheLightsOn() {
  return (
    <article className="klo-page">
      <header className="klo-hero">
        <div className="klo-shell">
          <div className="klo-topline">
            <Link className="klo-brand" to="/" aria-label="Forge Mode Development home">
              <span className="klo-brand-mark" aria-hidden="true">FM</span>
              <span>Forge Mode <small>Development</small></span>
            </Link>
            <span className="klo-status"><i aria-hidden="true" /> Concept preview · no fundraiser</span>
          </div>

          <div className="klo-hero-grid">
            <div className="klo-intro">
              <p className="klo-eyebrow">A Louisiana community idea · Halloween 2026</p>
              <h1>Keep the <em>lights</em> on.</h1>
              <p className="klo-lede">
                A neighborhood-first concept for a welcoming Halloween—developed around local hosts,
                clear logistics, and honest answers before any public ask.
              </p>
              <div className="klo-notice" role="note" aria-label="Current campaign status">
                <span className="klo-notice-icon" aria-hidden="true">i</span>
                <p><strong>No fundraiser is connected.</strong> This page does not accept donations,
                  and no candy distribution or partner operation is active.</p>
              </div>
            </div>

            <figure className="klo-art">
              <svg viewBox="0 0 660 430" role="img" aria-labelledby="klo-art-title klo-art-desc">
                <title id="klo-art-title">Illustrated neighborhood at dusk</title>
                <desc id="klo-art-desc">A stylized row of houses with a few warm porch lights under an evening sky. This is concept artwork, not a photograph of an actual event.</desc>
                <defs>
                  <linearGradient id="klo-sky" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#242b43" />
                    <stop offset="1" stopColor="#10141f" />
                  </linearGradient>
                  <linearGradient id="klo-road" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#33333b" />
                    <stop offset="1" stopColor="#17171d" />
                  </linearGradient>
                  <radialGradient id="klo-glow">
                    <stop offset="0" stopColor="#ffc567" stopOpacity=".58" />
                    <stop offset="1" stopColor="#ffc567" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width="660" height="430" rx="26" fill="url(#klo-sky)" />
                <circle cx="525" cy="83" r="34" fill="#f7dfad" opacity=".94" />
                <circle cx="110" cy="78" r="2" fill="#fff2d3" opacity=".8" />
                <circle cx="183" cy="116" r="2" fill="#fff2d3" opacity=".65" />
                <circle cx="343" cy="62" r="2" fill="#fff2d3" opacity=".72" />
                <circle cx="429" cy="142" r="1.7" fill="#fff2d3" opacity=".72" />
                <path d="M0 292 92 228l90 64v138H0z" fill="#34384a" />
                <path d="m68 246 24-18 26 18v7H68z" fill="#c96c39" />
                <rect x="27" y="279" width="34" height="45" rx="3" fill="#dfac61" />
                <rect x="122" y="278" width="27" height="59" rx="3" fill="#1a2030" />
                <path d="M166 306 260 238l94 68v124H166z" fill="#514448" />
                <path d="m234 257 26-19 26 19v7h-52z" fill="#d27c46" />
                <rect x="189" y="292" width="31" height="46" rx="3" fill="#202331" />
                <rect x="296" y="291" width="34" height="47" rx="3" fill="#f6bd67" />
                <path d="m345 300 88-63 90 63v130H345z" fill="#3b4650" />
                <path d="m406 255 27-18 28 18v7h-55z" fill="#ba7045" />
                <rect x="366" y="290" width="30" height="48" rx="3" fill="#f6bd67" />
                <rect x="466" y="286" width="34" height="55" rx="3" fill="#202531" />
                <path d="m502 306 76-55 82 55v124H502z" fill="#4a3f44" />
                <path d="m550 270 28-19 28 19v7h-56z" fill="#cf7c47" />
                <rect x="522" y="294" width="27" height="47" rx="3" fill="#202331" />
                <rect x="588" y="291" width="31" height="54" rx="3" fill="#f6bd67" />
                <ellipse cx="314" cy="351" rx="93" ry="66" fill="url(#klo-glow)" />
                <ellipse cx="382" cy="345" rx="75" ry="60" fill="url(#klo-glow)" />
                <path d="M0 374c130-22 240-16 330-4 108 15 198 3 330-19v79H0z" fill="url(#klo-road)" />
                <path d="M0 386c122-18 227-14 330-2 120 14 214 2 330-17" fill="none" stroke="#797274" strokeOpacity=".42" strokeWidth="2" />
                <path d="M295 402h45m38 0h27m40 0h31" stroke="#d7b477" strokeOpacity=".48" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <figcaption>Original concept illustration—not a photograph or depiction of a real distribution.</figcaption>
            </figure>
          </div>
        </div>
      </header>

      <div className="klo-shell klo-content">
        <section className="klo-fact" aria-labelledby="klo-fact-title">
          <div className="klo-fact-date"><span>LOUISIANA</span><strong>02.18.26</strong><small>Effective date</small></div>
          <div className="klo-fact-copy">
            <p className="klo-eyebrow">The state rule, precisely</p>
            <h2 id="klo-fact-title">A payment restriction—not a candy ban.</h2>
            <p>
              Louisiana’s SNAP waiver took effect February 18, 2026. SNAP benefits cannot be used for
              defined candy, soft drinks, or energy drinks. The waiver does not change household
              eligibility or monthly benefit levels; families may still buy those items with other
              forms of payment.
            </p>
            <a className="klo-source" href="https://ldh.la.gov/page/snap-food-restriction-waiver" target="_blank" rel="noopener noreferrer">
              Read Louisiana Department of Health guidance <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <p className="klo-source-note">This page describes Louisiana only. Rules, definitions, and legal status can differ elsewhere.</p>
          </div>
        </section>

        <section className="klo-section" aria-labelledby="klo-proposal-title">
          <div className="klo-section-head">
            <p className="klo-eyebrow">Before anything is promised</p>
            <h2 id="klo-proposal-title">A concept needs real-world partners.</h2>
            <p>This is an idea, not an active service. These are the checks a future effort would need to pass first.</p>
          </div>
          <div className="klo-checks">
            <article className="klo-check">
              <span className="klo-check-number">01</span>
              <p className="klo-check-state">TO CONFIRM</p>
              <h3>Local hosts</h3>
              <p>Find willing neighborhood partners and confirm locations, permissions, timing, and accessible routes.</p>
            </article>
            <article className="klo-check">
              <span className="klo-check-number">02</span>
              <p className="klo-check-state">TO CONFIRM</p>
              <h3>Sourcing &amp; safety</h3>
              <p>Document suppliers, sealed products, delivery steps, volunteer roles, and child-safety practices.</p>
            </article>
            <article className="klo-check">
              <span className="klo-check-number">03</span>
              <p className="klo-check-state">TO CONFIRM</p>
              <h3>Clear accounting</h3>
              <p>Identify who would hold any funds, what they could pay for, and how results would be reported without exposing households.</p>
            </article>
          </div>
        </section>

        <section className="klo-close" aria-labelledby="klo-close-title">
          <div>
            <p className="klo-eyebrow">No payment or personal-data collection</p>
            <h2 id="klo-close-title">Trust comes before a donation ask.</h2>
          </div>
          <div className="klo-close-copy">
            <p>No GoFundMe or payment link is connected. Any future fundraiser would need a confirmed organizer, destination, and public accounting plan before this page changes.</p>
            <Link to="/" className="klo-home-link">Back to Forge Mode <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
        </section>
      </div>
    </article>
  );
}

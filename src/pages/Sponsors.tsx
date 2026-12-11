import { ArrowUpRight, Check, Copy } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { SITE } from "../config/site";
import { CAMPAIGN, FUNDRAISER, IS_PREVIEW, PHOTOS } from "../data/keepTheLightsOn";
import {
  ASKS,
  FOUNDER,
  LETTER_PARAGRAPHS,
  OFFERS,
  REASONS,
  SEATS,
  SPONSOR_INTRO,
  letterText,
  sponsorMailto,
} from "../data/sponsorLetter";
import "./KeepTheLightsOn.css";
import "./Sponsors.css";

/* ── The open letter ──────────────────────────────────────────────────
 * Public page at /sponsors. Written to be read by a brand team and then
 * copied into an email by a human, so the letter is plain text in
 * src/data/sponsorLetter.ts and the copy button uses those exact words.
 *
 * The page ships with NO company names on it. That is not an oversight —
 * it is the argument. Every seat is blank until a partner says yes in
 * writing, and the page says so out loud.
 */

const PARTNER_COUNT = 0; // no partner has agreed to anything yet

export default function Sponsors() {
  const [copied, setCopied] = useState(false);

  async function copyLetter() {
    try {
      await navigator.clipboard.writeText(letterText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="klo-page spo-page">
      <p className="klo-draftbar" role="note">
        <span>Working draft</span> — no company has been contacted about
        this letter and no partnership exists. Nothing on this page names or
        implies a partner.
      </p>

      {/* ── hero ─────────────────────────────────────────────────── */}
      <header
        className="spo-hero"
        style={{ backgroundImage: `url('${PHOTOS.studio}')` }}
      >
        <div className="klo-wrap">
          <p className="spo-bar">
            <b>{CAMPAIGN.host}</b> sponsors <b>{CAMPAIGN.title}</b>
          </p>
          <p className="klo-label spo-eyebrow">{SPONSOR_INTRO.eyebrow}</p>
          <h1 className="spo-headline">{SPONSOR_INTRO.headline}</h1>
          <p className="spo-lede">{SPONSOR_INTRO.lede}</p>
          <div className="spo-ctarow">
            <a className="klo-cta" href="#letter">
              Read the letter
            </a>
            <a className="klo-cta spo-ghost" href="#seats">
              Partner with us
            </a>
          </div>
        </div>
      </header>

      {/* ── the seats ────────────────────────────────────────────── */}
      <section id="seats" className="spo-section" aria-labelledby="spo-seats">
        <div className="klo-wrap">
          <div className="spo-narrow spo-center">
            <p className="spo-counter">
              <b>{PARTNER_COUNT}</b>{" "}
              <span>
                industry partners so far — the first seat is open
              </span>
            </p>
            <h2 id="spo-seats" className="spo-h2">
              These seats are waiting. No names on them yet.
            </h2>
            <p className="spo-p">
              We are not going to publish a list of companies we have
              contacted, and we are absolutely not going to publish a list of
              companies who have not replied. That is not an invitation, it is
              pressure — and nobody should be shamed into generosity. The seats
              below stay blank until a partner says yes and tells us how they
              would like to be named.
            </p>
          </div>

          <div className="spo-seats">
            {SEATS.map((s) => (
              <div className={`spo-seat${s.open ? " spo-seat-open" : ""}`} key={s.id}>
                <p className="spo-seat-status">
                  {s.open ? "Founding partner · open" : "Open"}
                </p>
                <p className="spo-seat-mark">{s.label}</p>
                <p className="spo-seat-ask">{s.ask}</p>
                {s.open ? (
                  <a className="spo-seat-link" href={sponsorMailto()}>
                    Start a conversation
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            ))}
          </div>

          <div className="spo-flag">
            <strong>Our promise to any company considering this.</strong>
            <p>
              We will never list your name here without your written
              permission. We will never publish that you were asked, that you
              declined, or that you did not respond. A “no” is a legitimate
              business decision and it stays private. The only names that ever
              appear on this page are the names of people who chose to be here.
            </p>
          </div>
        </div>
      </section>

      {/* ── the letter ───────────────────────────────────────────── */}
      <section id="letter" className="spo-section spo-alt" aria-labelledby="spo-letter">
        <div className="klo-wrap spo-narrow">
          <p className="klo-label spo-center">The ask, in full</p>
          <div className="spo-letter">
            <p className="spo-meta">
              Open letter · {new Date().toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}{" "}
              · To the candy manufacturers, retailers and distributors of the
              United States
            </p>
            {LETTER_PARAGRAPHS.map((para, i) => (
              <p key={i} className={i === 3 ? "spo-pull" : undefined}>
                {para}
              </p>
            ))}
            <div className="spo-sig">
              <b>{FOUNDER}</b>
              <span>
                Founder, {CAMPAIGN.host}
                <br />
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a> ·{" "}
                <a href={SITE.contactHref}>{SITE.email}</a>
              </span>
            </div>
          </div>

          <div className="spo-ctarow spo-center-row">
            <button type="button" className="klo-cta" onClick={copyLetter}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Copied" : "Copy letter text"}
            </button>
            <a className="klo-cta spo-ghost" href="#seats">
              See the open seats
            </a>
          </div>
          <p className="spo-copynote">
            The button copies the letter exactly as written above, so an email
            to a brand team says what this page says. Contacts for outreach are
            kept on the{" "}
            <Link to="/outreach">staff outreach page</Link>, not here.
          </p>
        </div>
      </section>

      {/* ── what we're asking for / offering ─────────────────────── */}
      <section className="spo-section" aria-labelledby="spo-ask">
        <div className="klo-wrap">
          <div className="spo-split">
            <div>
              <h2 id="spo-ask" className="spo-h2">
                What we are asking for.
              </h2>
              <ul className="spo-list">
                {ASKS.map((a) => (
                  <li key={a.title}>
                    <b>{a.title}.</b> {a.body}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="spo-h2">What we are offering back.</h2>
              <ul className="spo-list">
                {OFFERS.map((o) => (
                  <li key={o.title}>
                    <b>{o.title}.</b> {o.body}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── six reasons for the brand team ───────────────────────── */}
      <section className="spo-section spo-dark" aria-labelledby="spo-why">
        <div className="klo-wrap">
          <div className="spo-narrow spo-center">
            <p className="klo-label spo-center">For the brand team reading this</p>
            <h2 id="spo-why" className="spo-h2">
              Why this is the cheapest good press you will buy this year.
            </h2>
          </div>
          <div className="spo-reasons">
            {REASONS.map((r) => (
              <article className="spo-reason" key={r.n}>
                <p className="spo-reason-n">{r.n}</p>
                <h3>{r.title}</h3>
                <p>{r.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── why there are no logos ───────────────────────────────── */}
      <section className="spo-section" aria-labelledby="spo-logos">
        <div className="klo-wrap spo-narrow">
          <div className="spo-flag spo-flag-plain">
            <h2 id="spo-logos" className="spo-h3">
              Why there are no logos on this page
            </h2>
            <p>
              We could have mocked up trucks covered in brands you would
              recognize. We did not, and we will not.
            </p>
            <p>
              Not because of lawyers — because this initiative asks strangers
              to trust us with money for children. The first time we imply
              something that is not true, we have spent the only thing we
              actually have. No company has agreed to anything yet, so no
              company’s mark is here. The day one signs, theirs goes up with
              their blessing and their art direction.
            </p>
            <p>
              <strong>
                If we will be this careful about a logo, you can guess how
                careful we will be with your twenty dollars.
              </strong>
            </p>
          </div>

          <div className="spo-ctarow spo-center-row">
            <a className="klo-cta" href={sponsorMailto()}>
              Talk to us
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <Link className="klo-cta spo-ghost" to="/keep-the-lights-on">
              Read the campaign
            </Link>
          </div>
        </div>
      </section>

      {/* ── disclaimers ──────────────────────────────────────────── */}
      <footer className="klo-footer">
        <div className="klo-wrap">
          <p className="klo-footer-head">
            <strong>{CAMPAIGN.title}</strong> — organized by{" "}
            {CAMPAIGN.organizer} and {CAMPAIGN.coOrganizer}, sponsored by {CAMPAIGN.host}.
          </p>
          <div className="klo-disc">
            <p>
              No company named on this page is a partner, sponsor, or endorser,
              because no company is named on this page. Any future partner is
              listed only with written permission. All trademarks remain the
              property of their respective owners.
            </p>
            <p>
              {IS_PREVIEW
                ? "No fundraiser is connected. This page does not accept donations, and no candy has been purchased, promised, or distributed."
                : `Donations are collected and held by ${FUNDRAISER.platform}. ${CAMPAIGN.host} does not collect, hold, process, or receive any portion of donated funds.`}
            </p>
            <p>
              This is a personal fundraiser, not a registered charity.
              Contributions are not tax-deductible as charitable
              contributions.
            </p>
            <p>
              SNAP rules vary by state and change often. This letter describes
              them as a state-by-state change, never as a nationwide ban.
            </p>
            <p>
              Press and partnerships: <a href={sponsorMailto()}>{SITE.email}</a>{" "}
              · <a href={SITE.contactHref}>{SITE.email}</a>
            </p>
          </div>
        </div>
      </footer>
    </article>
  );
}

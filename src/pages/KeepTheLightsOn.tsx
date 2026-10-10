import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import {
  CAMPAIGN,
  FUNDRAISER,
  IS_PREVIEW,
  PHOTOS,
  POLICY,
  PROMISES,
  VOICES,
} from "../data/keepTheLightsOn";
import "./KeepTheLightsOn.css";

/* ── Keep the Lights On ───────────────────────────────────────────────
 * A long-scroll campaign page. The whole thing is a walk, not a pitch
 * deck: photograph, then words, then photograph. No text sits on top of
 * any picture, and the closer is a single wordless frame.
 *
 * All copy and imagery comes from src/data/keepTheLightsOn.ts so the
 * page can be reviewed as a document rather than hunted for in markup.
 * The donate button is honest by construction: with no live fundraiser
 * URL it renders a "not yet" panel instead of a button that would lead
 * nowhere.
 */

function DonateButton({ className = "klo-cta" }: { className?: string }) {
  if (!FUNDRAISER.url) {
    /* Deliberately NOT given the .klo-cta class — nothing here should
     * look or behave like a link that goes somewhere. */
    return (
      <p className="klo-cta-pending" role="note">
        <strong>The donation link isn’t connected yet.</strong>
        <span>
          When the fundraiser is live, the link lands here —
          and this page will say so plainly.
        </span>
      </p>
    );
  }
  return (
    <a className={className} href={FUNDRAISER.url} target="_blank" rel="noopener noreferrer">
      Donate through {FUNDRAISER.platform}
    </a>
  );
}

function Plate({
  src,
  alt,
  kicker,
  title,
  body,
  priority = false,
}: {
  src: string;
  alt: string;
  kicker?: string;
  title?: string;
  body: string;
  priority?: boolean;
}) {
  return (
    <figure className="klo-plate">
      <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" />
      <figcaption>
        <div className="klo-plate-inner">
          {kicker ? <p className="klo-cap-k">{kicker}</p> : null}
          {title ? <p className="klo-cap-t">{title}</p> : null}
          <p className="klo-cap-p">{body}</p>
        </div>
      </figcaption>
    </figure>
  );
}

export default function KeepTheLightsOn() {
  return (
    <article className="klo-page">
      {IS_PREVIEW ? (
        <p className="klo-draftbar" role="note">
          <span>Working draft</span> — this is the campaign as written, awaiting
          the organizer’s approval. No fundraiser is connected and nothing here
          collects money or personal information.
        </p>
      ) : null}

      {/* ── masthead ───────────────────────────────────────────────── */}
      <header
        className="klo-masthead"
        style={{ backgroundImage: `url('${PHOTOS.masthead}')` }}
      >
        <div className="klo-wrap">
          <p className="klo-fm">{CAMPAIGN.hostShort.toUpperCase()}</p>
          <p className="klo-fmsub">Website Development Incorporated</p>

          <p className="klo-divider">
            <i aria-hidden="true" />
            <span>presents</span>
            <i aria-hidden="true" />
          </p>

          <h1 className="klo-title">
            Keep the <em>Lights</em> On
          </h1>
          <p className="klo-subtitle">{CAMPAIGN.subtitle}</p>

          <p className="klo-credit">
            <span className="klo-hair" aria-hidden="true" />
            An initiative by <b>{CAMPAIGN.organizer}</b> and <b>{CAMPAIGN.coOrganizer}</b>
            <br />
            Donations collected through <b>{FUNDRAISER.platform}</b>
            <br />
            {CAMPAIGN.hostShort} receives <b>no portion</b> of any donation.
          </p>
          <span className="klo-scroll" aria-hidden="true" />
        </div>
      </header>

      {/* ── the opening image: a mother and her boy, walking ──────── */}
      <Plate
        src={PHOTOS.walkToStore}
        priority
        alt="A mother and her young son walking hand in hand along a leaf-strewn sidewalk toward the lit windows of a corner grocery store"
        title="This is the walk. Everything else is what happens at the doors."
        body="A mother and her son, on their way to the store a few days before Halloween. Nothing about them looks like a statistic — and that is the entire point."
      />

      {/* ── I. the world we live in ────────────────────────────────── */}
      <section className="klo-chapter klo-dark" aria-labelledby="klo-world">
        <div className="klo-wrap klo-col">
          <p className="klo-label">One — the world we live in</p>
          <h2 id="klo-world" className="klo-verse klo-lead">
            It is a strange time to be raising a kid in this country.
          </h2>
          <p className="klo-verse">
            Prices keep climbing. Paychecks do not. A lot of people have stopped
            believing that anyone in charge is looking out for them — and
            whether or not you share that feeling, the uncertainty is real, and
            it is not evenly spread. It lands hardest on the families with the
            least room to absorb it.
          </p>
          <hr className="klo-rule" />
          <p className="klo-verse">
            Political fights break out over almost everything. But there are
            still a couple of things we can all agree on.
          </p>
          <div className="klo-agree">
            <p className="klo-agree-item">
              <b>One.</b> Nobody actually knows what the government is going to
              do next.
            </p>
            <p className="klo-agree-item">
              <b>Two.</b> Children should be protected from it either way.
            </p>
          </div>
          <p className="klo-verse">
            That is the whole reason this page exists. <em>Keep the Lights On</em>{" "}
            is not a party and it is not a policy argument. It is one thing we
            can do for some kids this Halloween, without waiting on anybody in
            Baton Rouge or Washington to decide anything.
          </p>
        </div>
      </section>

      <Plate
        src={PHOTOS.grocery}
        priority
        alt="A mother and her young daughter at a grocery checkout, paying with a benefits card while the cashier smiles at them"
        kicker="Two — the store"
        title="She is doing everything right."
        body="The card in her hand buys the milk, the eggs, the bread, the potatoes, and the broccoli. It is the difference between dinner and no dinner, and it has kept more children fed than every charity in this country put together. Nobody here is arguing with that."
      />

      {/* ── III. the program ──────────────────────────────────────── */}
      <section className="klo-chapter" aria-labelledby="klo-program">
        <div className="klo-wrap klo-col">
          <p className="klo-label">Three — the program</p>
          <h2 id="klo-program" className="klo-verse klo-lead">
            The program is not the villain of this story.
          </h2>
          <p className="klo-verse">
            SNAP has been one of the steadiest things in a lot of unstable
            lives. It was never generous. It was never meant to be — it was
            meant to be <b>enough to get to the end of the month</b>, and for
            millions of households across the country it has been exactly that.
          </p>
          <p className="klo-verse">
            On most streets, that is the entire relationship anybody has with
            it. A card, a checkout, a few quiet minutes, and then home.
          </p>
        </div>
      </section>

      {/* ── IV. the list ──────────────────────────────────────────── */}
      <section className="klo-chapter klo-tight" aria-labelledby="klo-list">
        <div className="klo-wrap klo-col">
          <p className="klo-label">Four — the list</p>
          <h2 id="klo-list" className="klo-verse klo-lead">
            But the list of what it could buy got shorter.
          </h2>
          <p className="klo-verse">
            Beginning in 2026, state by state, candy came off the list. On most
            streets that is a footnote — a line in a bill nobody reads twice. If
            you have cash in your pocket, you never notice it happened.
          </p>
          <p className="klo-verse">
            <em>
              On a street where nearly every house is on that program, it is a
              different thing entirely.
            </em>
          </p>
        </div>
      </section>

      <section className="klo-factbox" aria-labelledby="klo-fact-title">
        <div className="klo-wrap klo-factgrid">
          <div className="klo-factdate">
            <span>Louisiana</span>
            <strong>02.18.26</strong>
            <small>Effective date</small>
          </div>
          <div className="klo-factcopy">
            <p className="klo-label">{POLICY.label}</p>
            <h2 id="klo-fact-title">{POLICY.headline}</h2>
            <p>{POLICY.body}</p>
            <a
              className="klo-source"
              href={POLICY.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {POLICY.sourceLabel}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <p className="klo-sourcenote">{POLICY.scope}</p>
            <p className="klo-sourcenote">{POLICY.sourceNote}</p>
          </div>
        </div>
      </section>

      <Plate
        src={PHOTOS.policy}
        alt="Officials seated at a long table with signed documents in front of them"
        body="The benefit amount mostly stayed the same. Only the list changed — and each state writes its own. This is not a story about people being given less to eat. It is a story about one small, silly, wonderful thing moving just out of reach."
      />

      {/* ── V. the street ─────────────────────────────────────────── */}
      <section className="klo-chapter klo-darker" aria-labelledby="klo-street">
        <div className="klo-wrap klo-col">
          <p className="klo-label">Five — the street</p>
          <h2 id="klo-street" className="klo-verse klo-lead">
            So now picture one street.
          </h2>
          <p className="klo-verse">
            Not a street where a few families struggle. A street where{" "}
            <em>nearly everybody</em> is on the program. Where the money was
            already spent before the month started, and a dollar that was never
            spare is still not spare.
          </p>
          <hr className="klo-rule" />
          <p className="klo-verse">
            Halloween comes. The bowls stay empty. So the porch lights stay off —
            because you don’t sit on your step all evening waiting to explain to
            somebody’s kid that you have nothing to give.
          </p>
          <p className="klo-verse klo-beat">
            A boy walks the whole block. He knocks on four doors. He comes home
            early, with almost nothing — and he learns something about where he
            lives that he won’t have words for until he is forty.
          </p>
        </div>
      </section>

      <Plate
        src={PHOTOS.darkDoor}
        alt="A small child in a costume standing alone at the bottom of dark front steps, holding an orange bucket"
        body="This is the part nobody films. It is not about candy. It is about a kid quietly learning that his street is the street that gets skipped."
      />

      {/* ── VI. the table ─────────────────────────────────────────── */}
      <Plate
        src={PHOTOS.kitchenTable}
        alt="Two people sitting across a kitchen table at night, a notebook open between them, working through a plan"
        kicker="Six — the table"
        title="Two people. One kitchen table. One notebook."
        body={`${CAMPAIGN.coOrganizer} brought it up. Her brother had lived it. Neither of them can fix poverty — that was never the plan, and this page will not pretend otherwise. They just did not want one more kid walking home in the dark.`}
      />

      {/* ── VII. the plan ─────────────────────────────────────────── */}
      <section className="klo-chapter" aria-labelledby="klo-plan">
        <div className="klo-wrap klo-col">
          <p className="klo-label">Seven — the plan</p>
          <h2 id="klo-plan" className="klo-verse klo-lead">
            Here is the whole idea. It is not complicated.
          </h2>
          <p className="klo-verse klo-beat">
            <b>
              You give what you can. We buy the candy in bulk. Trucks bring it
              into the neighborhood. And the neighbors hand it out from their
              own front doors.
            </b>
          </p>
          <p className="klo-plain">
            Small donations pool into wholesale orders — pallets, not bags.
            Then it goes to the people who live there, so for one night they get
            to be the household with the full bowl.
          </p>
          <div className="klo-promises">
            {PROMISES.map((p) => (
              <article className="klo-promise" key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </article>
            ))}
          </div>
          <div className="klo-btnrow">
            <DonateButton />
          </div>
        </div>
      </section>

      {/* ── VIII. what your money does ────────────────────────────── */}
      <section className="klo-chapter klo-alt klo-tight" aria-labelledby="klo-work">
        <div className="klo-wrap klo-col klo-center">
          <p className="klo-label">Eight — what your money does</p>
          <h2 id="klo-work" className="klo-beatline">
            And then it starts to move.
          </h2>
        </div>
      </section>

      <Plate
        src={PHOTOS.truckBacking}
        alt="A delivery truck with campaign graphics backed into a residential street, workers moving cases of candy"
        title="The trucks back in."
        body="Cases stacked on pallets, bought at wholesale, unloaded in daylight on the actual block — not stored in a warehouse across town waiting for a form."
      />

      <Plate
        src={PHOTOS.flowing}
        alt="Volunteers and neighbors on a porch passing sealed bags of candy between boxes and people"
        title="The candy goes to the neighbors. Not to us."
        body="Sealed bags, hand to hand, to the households on that street. No line to stand in, no proof to show, no name taken, nothing signed."
      />

      <Plate
        src={PHOTOS.litStreet}
        alt="A residential street at dusk with every porch lit and costumed children running between houses"
        title="And on the thirty-first, the whole block comes on at once."
        body="Full bowls at every door. Parents standing on the sidewalk watching their kids run. A street that looks exactly like every other street on Halloween, because that is all it ever needed to be."
      />

      <div className="klo-duo">
        <figure className="klo-plate klo-plate-half">
          <img
            src={PHOTOS.joy}
            alt="A costumed child grinning at a handful of wrapped candy bars"
            loading="lazy"
            decoding="async"
          />
          <figcaption>
            <div className="klo-plate-inner">
              <p className="klo-cap-t">A handful of candy is not a small thing.</p>
              <p className="klo-cap-p">
                Not to a kid who has been watching everybody else have things.
                It is proof the world has something in it for them, too.
              </p>
            </div>
          </figcaption>
        </figure>
        <figure className="klo-plate klo-plate-half">
          <img
            src={PHOTOS.parent}
            alt="A parent kneeling on a sidewalk to hug a child in a unicorn costume"
            loading="lazy"
            decoding="async"
          />
          <figcaption>
            <div className="klo-plate-inner">
              <p className="klo-cap-t">And a parent gets one night off from the math.</p>
              <p className="klo-cap-p">
                No weighing what the kids need against the one small thing that
                would make them light up.
              </p>
            </div>
          </figcaption>
        </figure>
      </div>

      <Plate
        src={PHOTOS.walking}
        alt="Parents walking down a sidewalk with two small costumed children between them"
        body="That is the entire return on it. Not a program, not a handout — one ordinary evening, in a neighborhood that stopped expecting one."
      />

      {/* ── IX. who's hosting this ────────────────────────────────── */}
      <Plate
        src={PHOTOS.studio}
        alt="A small office at night, people working at warmly lit desks"
        kicker="Nine — who’s hosting this"
        title={`${CAMPAIGN.hostShort} builds websites for a living.`}
        body={`A small company in Louisiana with a short history and a long memory of being broke. It pays for this page, the artwork, and the outreach, and it takes nothing back out. The only thing ${CAMPAIGN.hostShort} wants from this is for it to work.`}
      />

      {/* ── X. in our own words ───────────────────────────────────── */}
      <section className="klo-chapter klo-dark" aria-labelledby="klo-voices">
        <div className="klo-wrap klo-col klo-center">
          <p className="klo-label">Ten — in our own words</p>
          <h2 id="klo-voices" className="klo-beatline">
            Why we’re the ones asking.
          </h2>
        </div>
        <div className="klo-wrap klo-voices">
          {VOICES.map((v) => (
            <article className="klo-voice" key={v.id}>
              {v.src ? (
                <div className="klo-vframe">
                  <iframe
                    src={v.src}
                    title={`${v.who} — ${v.role}`}
                    loading="lazy"
                    allowFullScreen
                  />
                </div>
              ) : (
                <p className="klo-vempty">
                  <span>Video slot — not recorded yet</span>
                  This frame is where the video goes. It is empty on purpose;
                  we would rather show you a placeholder than a fake player.
                </p>
              )}
              <div className="klo-vmeta">
                <h3>
                  {v.who} <span>— {v.role}</span>
                </h3>
                <p>{v.blurb}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── the closer: one wordless frame ────────────────────────── */}
      <figure className="klo-closer-plate">
        <img
          src={PHOTOS.closer}
          alt=""
          loading="lazy"
          decoding="async"
          aria-hidden="true"
        />
      </figure>

      <section className="klo-closer" aria-labelledby="klo-closer-title">
        <div className="klo-wrap">
          <h2 id="klo-closer-title" className="klo-final">
            Make sure no kid has to go through this again.
          </h2>
          <p className="klo-closer-sub">
            Five dollars fills a bowl. A bowl lights a door. Enough doors and
            the street comes on the way it is supposed to.
          </p>
          <div className="klo-btnrow">
            <DonateButton />
          </div>
          <p className="klo-gratitude">
            {CAMPAIGN.hostShort} says thank you. <b>{CAMPAIGN.organizer}</b> and{" "}
            <b>{CAMPAIGN.coOrganizer}</b> say thank you.{" "}
            <span className="klo-big">
              But the children are the ones who will be grateful.
            </span>
          </p>
          <p className="klo-tag">{CAMPAIGN.tagline}</p>
          <p className="klo-backlink">
            <Link to="/">Back to {CAMPAIGN.hostShort}</Link>
          </p>
        </div>
      </section>

      {/* ── the disclaimers, in plain sight ───────────────────────── */}
      <footer className="klo-footer">
        <div className="klo-wrap">
          <p className="klo-footer-head">
            <strong>{CAMPAIGN.title}</strong> — hosted by {CAMPAIGN.host}. An
            initiative by {CAMPAIGN.organizer} and {CAMPAIGN.coOrganizer}.
          </p>
          <div className="klo-disc">
            <p>
              {IS_PREVIEW
                ? "No fundraiser is connected. This page does not accept donations, and no candy has been purchased, promised, or distributed."
                : `Donations are collected and held by ${FUNDRAISER.platform}. ${CAMPAIGN.host} does not collect, hold, process, or receive any portion of donated funds.`}
            </p>
            <p>
              This is a personal fundraiser, not a registered charity.
              Contributions are not tax-deductible as charitable contributions.
            </p>
            <p>
              The photographs on this page are illustrative artwork. The trucks
              and graphics are original campaign artwork. No affiliation with,
              sponsorship by, or endorsement from any candy manufacturer or
              brand is implied.
            </p>
            <p>
              SNAP rules vary by state and change often. We describe them state
              by state and never as a nationwide ban.
            </p>
            <p>
              Questions, press, or partnership:{" "}
              <Link to="/contact">contact {CAMPAIGN.hostShort}</Link>.
            </p>
          </div>
        </div>
      </footer>
    </article>
  );
}

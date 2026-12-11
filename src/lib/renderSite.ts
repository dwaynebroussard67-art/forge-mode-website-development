import type { SiteContent, Theme, ThemeLayout } from "./types";
import type { CardStyle, HeroStyle, NavStyle, Rhythm } from "./types";
import { DEFAULT_FEATURES, FEATURE_CLOSET, featurePrice } from "../data/featureCloset";

/* Renders a complete, standalone website from a theme + content.
 *  - 1 page  → long-scroll single page
 *  - 2–10    → hash-routed multi-page plan
 *  - onlyPage (internal) → one physical .html file for zip export
 *  - edit:true → injects the Forge Mode selection bridge
 *
 * The theme carries a `layout` (hero / nav / cards / rhythm / order). That
 * is what makes two templates in the same industry look like different
 * websites instead of the same website in a different colour — a palette
 * swap leaves the DOM identical, and identical DOMs are what a prospect
 * notices when they click through five of them. */

export interface SocialConfig {
  title?: string;
  description?: string;
  image?: string;
  canonicalUrl?: string;
  campaign?: string;
}

export interface RenderOpts {
  pageCount: number;
  /** Omitted uses ready included features; explicit selections control available optional blocks. */
  features?: readonly string[];
  edit?: boolean;
  onlyPage?: PageId;
  social?: SocialConfig;
  /** Removes the visible draft notice only after the operator attests fact review. */
  factReviewed?: boolean;
}

export const PAGE_ORDER = [
  "home", "services", "about", "gallery", "reviews",
  "specials", "faq", "team", "news", "contact",
] as const;
export type PageId = (typeof PAGE_ORDER)[number];

/** Everything after the hero, in the order the house tells the story. */
export const SECTION_ORDER = PAGE_ORDER.filter((p) => p !== "home");

export const LABEL: Record<PageId, string> = {
  home: "Home", services: "Services", about: "About", gallery: "Gallery",
  reviews: "Reviews", specials: "Specials", faq: "FAQ", team: "Team",
  news: "News", contact: "Contact",
};

const DEFAULT_LAYOUT: Required<ThemeLayout> = {
  hero: "fullbleed",
  nav: "bar",
  cards: "grid",
  rhythm: "banded",
  order: SECTION_ORDER,
};

/** A theme with no layout gets the house default; a theme with a partial
 *  one gets the missing axes filled in, so a template can declare just the
 *  hero it wants and inherit the rest. */
export function layoutOf(t: Theme): Required<ThemeLayout> {
  const l = t.layout;
  if (!l) return DEFAULT_LAYOUT;
  const order = l.order?.length
    ? orderedSections(l.order)
    : DEFAULT_LAYOUT.order;
  return {
    hero: l.hero ?? DEFAULT_LAYOUT.hero,
    nav: l.nav ?? DEFAULT_LAYOUT.nav,
    cards: l.cards ?? DEFAULT_LAYOUT.cards,
    rhythm: l.rhythm ?? DEFAULT_LAYOUT.rhythm,
    order,
  };
}

/** Put the ids named in `order` first (in that order), then the rest in
 *  house order. Unknown ids are ignored, so a typo can't drop a section. */
function orderedSections(order: readonly string[]): PageId[] {
  const wanted = order.filter((id): id is PageId =>
    (SECTION_ORDER as readonly string[]).includes(id)
  );
  const rest = SECTION_ORDER.filter((id) => !wanted.includes(id));
  return [...wanted, ...rest];
}

/** One-page builds are a long scroll. Multi-page builds reserve a Home
 *  and Contact page, then fill the requested count with ordered sections. */
export function planPages(pageCount: number, order?: readonly string[]): PageId[] {
  const n = Math.min(Math.max(Math.round(pageCount), 1), PAGE_ORDER.length);
  if (n === 1) return ["home"];
  const seq = order?.length ? orderedSections(order) : SECTION_ORDER;
  const contentPages = seq.filter((p) => p !== "contact").slice(0, n - 2);
  return ["home", ...contentPages, "contact"];
}

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** JSON string literal safe to place inside an inline <script> element. */
const scriptJson = (value: unknown) =>
  JSON.stringify(String(value ?? ""))
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

const safeImageSrc = (value: unknown): string => {
  const raw = String(value ?? "").trim();
  const fallback = "/images/brand-studio.jpg";
  if (!raw || raw.length > 2048 || /[\u0000-\u001f\\]/.test(raw)) return fallback;
  if (raw.startsWith("/") && !raw.startsWith("//")) return esc(raw);
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password) return fallback;
    return esc(url.href);
  } catch {
    return fallback;
  }
};

const fam = (f: string) => f.replace(/ /g, "+");
const tel = (s: string) => s.replace(/[^0-9+]/g, "");
/* A contact fact is real only when it has the shape of one. Placeholders are
 * bracketed (PLACEHOLDER_* in contentEngine.ts), so they never become tel: or
 * mailto: links and never show up on the page as dead links. */
const isPlaceholder = (s: string) => s.trim().startsWith("[");
const hasPhone = (s: string) => tel(s).replace(/\D/g, "").length >= 7;
const hasEmail = (s: string) => !isPlaceholder(s) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
const hasAddress = (s: string) => !!s.trim() && !isPlaceholder(s);
const directionsHref = (address: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address.trim())}`;
const town = (c: SiteContent) =>
  isPlaceholder(c.address) ? "[Add your city]" : c.address.split(",").slice(-2).join(",").trim();

function stars(n: number): string {
  const s = Math.max(0, Math.min(5, n));
  return "★".repeat(s) + "☆".repeat(5 - s);
}

/* ── sections ─────────────────────────────────────────────────────── */

const sec = (id: string, title: string, kicker: string, inner: string) => `
<section class="sec" id="sec-${id}" data-fm-sec="${id}">
  <div class="wrap">
    <p class="kicker">${esc(kicker)}</p>
    <h2>${esc(title)}</h2>
    ${inner}
  </div>
</section>`;

/* ── heroes ───────────────────────────────────────────────────────── */

function contactCtaLabel(value: string): string {
  const label = value.trim();
  if (/^(?:call|phone)\b/i.test(label)) return "View contact details";
  if (/\b(book|booking|appointment|schedule)\b/i.test(label)) return "Ask about appointments";
  if (/\b(reserve|reservation|waitlist)\b/i.test(label)) return "Ask about reservations";
  if (/\b(order|online|shop|buy|purchase|pickup|pre[- ]?order)\b/i.test(label)) return "Ask about ordering";
  if (/\b(available|availability|day pass)\b/i.test(label)) return "Ask about availability";
  return label || "Get in touch";
}

const heroCta = (t: Theme, c: SiteContent, contactHref: string) => `
    <div class="hero-cta">
      <a class="btn" href="${contactHref}" data-nav="contact">${esc(contactCtaLabel(t.cta ?? "Get in touch"))}</a>
      ${hasPhone(c.phone) ? `<a class="btn ghost" href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a>` : `<span class="btn ghost">${esc(c.phone)}</span>`}
    </div>`;

/** Photo behind everything, words on top. The house original. */
const heroFullbleed = (t: Theme, c: SiteContent, contactHref: string) => `
<section class="hero fullbleed" id="sec-home" data-fm-sec="hero">
  <div class="hero-bg" style="background-image:url('${t.image}')"></div>
  <div class="hero-veil"></div>
  <div class="wrap hero-in">
    <p class="kicker on-dark">${esc(c.industry)} — ${esc(town(c))}</p>
    <h1>${esc(c.businessName)}</h1>
    <p class="tagline">${esc(c.tagline)}</p>
    ${heroCta(t, c, contactHref)}
  </div>
</section>`;

/** Words on one side, the photo hung in a plate on the other. Reads
 *  editorial rather than billboard. */
const heroSplit = (t: Theme, c: SiteContent, contactHref: string) => `
<section class="hero split" id="sec-home" data-fm-sec="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="kicker">${esc(c.industry)} — ${esc(town(c))}</p>
      <h1>${esc(c.businessName)}</h1>
      <p class="tagline">${esc(c.tagline)}</p>
      ${heroCta(t, c, contactHref)}
    </div>
    <figure class="hero-plate">
      <img src="${t.image}" alt="${esc(c.businessName)}">
    </figure>
  </div>
</section>`;

/** Photo behind, words centred down the middle. Formal, symmetrical. */
const heroCentered = (t: Theme, c: SiteContent, contactHref: string) => `
<section class="hero centered" id="sec-home" data-fm-sec="hero">
  <div class="hero-bg" style="background-image:url('${t.image}')"></div>
  <div class="hero-veil"></div>
  <div class="wrap hero-in">
    <p class="kicker on-dark">${esc(c.industry)}</p>
    <h1>${esc(c.businessName)}</h1>
    <p class="tagline mid">${esc(c.tagline)}</p>
    <p class="hero-town">${esc(town(c))}</p>
    ${heroCta(t, c, contactHref)}
  </div>
</section>`;

/** A short dark band with the photo hung off to one side. Compact —
 *  gets to the content faster than a full-screen opener. */
const heroBand = (t: Theme, c: SiteContent, contactHref: string) => `
<section class="hero band" id="sec-home" data-fm-sec="hero">
  <div class="wrap band-in">
    <div class="band-copy">
      <p class="kicker on-dark">${esc(c.industry)} — ${esc(town(c))}</p>
      <h1>${esc(c.businessName)}</h1>
      <p class="tagline">${esc(c.tagline)}</p>
      ${heroCta(t, c, contactHref)}
    </div>
    <div class="band-shot" style="background-image:url('${t.image}')"></div>
  </div>
</section>`;

/** No photo at all — the name set huge, with the services running past
 *  underneath. For businesses whose work is the words, not the storefront. */
const heroType = (t: Theme, c: SiteContent, contactHref: string) => `
<section class="hero type" id="sec-home" data-fm-sec="hero">
  <div class="wrap hero-in">
    <p class="kicker">${esc(c.industry)} — ${esc(town(c))}</p>
    <h1 class="display-xl">${esc(c.businessName)}</h1>
    <p class="tagline">${esc(c.tagline)}</p>
    ${heroCta(t, c, contactHref)}
  </div>
  <div class="ticker">
    <div class="ticker-run">
      ${c.services.map((s) => `<span>${esc(s.name)}</span>`).join('<i aria-hidden="true">◆</i>')}
    </div>
  </div>
</section>`;

const HEROES: Record<HeroStyle, (t: Theme, c: SiteContent, href: string) => string> = {
  fullbleed: heroFullbleed,
  split: heroSplit,
  centered: heroCentered,
  band: heroBand,
  type: heroType,
};

function heroHtml(t: Theme, c: SiteContent, contactHref: string): string {
  return HEROES[layoutOf(t).hero](t, c, contactHref);
}

function heroLite(t: Theme, c: SiteContent, label: string): string {
  const style = layoutOf(t).hero;
  return `
<section class="hero lite ${style}" data-fm-sec="hero">
  <div class="hero-bg" style="background-image:url('${t.image}')"></div>
  <div class="hero-veil"></div>
  <div class="wrap hero-in">
    <p class="kicker on-dark">${esc(c.businessName)} · ${esc(town(c))}</p>
    <h1>${esc(label)}</h1>
  </div>
</section>`;
}

const introHtml = (t: Theme, c: SiteContent) => {
  const chips = t.trust ?? ["Locally owned", "Established & trusted", "Straight prices"];
  return `
<section class="sec" data-fm-sec="intro">
  <div class="wrap split">
    <div>
      <p class="kicker">Welcome</p>
      <h2>${esc(c.businessName)}</h2>
      <p class="lead">${esc(c.intro)}</p>
    </div>
    <div class="chips">
      ${chips.map((chip) => `<span class="chip">${esc(chip)}</span>`).join("")}
    </div>
  </div>
</section>`;
};

/* ── list arrangements ────────────────────────────────────────────── */

/** Services / specials: five genuinely different ways to set the same
 *  list. `cards` comes from the theme, so two templates in one industry
 *  can price the same work and still not look alike. */
function offerList(
  raw: { name?: string; title?: string; desc: string; price?: string }[],
  cards: CardStyle,
  accentClass: string
): string {
  /* Services call it `name`, specials call it `title` — same list shape,
   * two vocabularies. Normalise once here rather than forking the markup. */
  const items = raw.map((s) => ({ name: s.name ?? s.title ?? "", desc: s.desc, price: s.price }));
  switch (cards) {
    case "ledger":
      return `
  <ol class="ledger">
    ${items.map((s, i) => `
      <li class="ledger-row">
        <span class="ledger-n">${String(i + 1).padStart(2, "0")}</span>
        <div class="ledger-main">
          <h3>${esc(s.name)}</h3>
          <p>${esc(s.desc)}</p>
        </div>
        ${s.price ? `<span class="ledger-price">${esc(s.price)}</span>` : ""}
      </li>`).join("")}
  </ol>`;
    case "stack":
      return `
  <div class="stack">
    ${items.map((s) => `
      <article class="card stack-card">
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.desc)}</p>
        ${s.price ? `<span class="price">${esc(s.price)}</span>` : ""}
      </article>`).join("")}
  </div>`;
    case "row":
      return `
  <div class="rows">
    ${items.map((s) => `
      <article class="card row-card">
        <span class="row-mark" aria-hidden="true"></span>
        <div class="row-main">
          <h3>${esc(s.name)}</h3>
          <p>${esc(s.desc)}</p>
        </div>
        ${s.price ? `<span class="price">${esc(s.price)}</span>` : ""}
      </article>`).join("")}
  </div>`;
    case "mosaic":
      return `
  <div class="mosaic">
    ${items.map((s, i) => `
      <article class="card mosaic-cell ${i === 0 ? "lead" : ""} ${accentClass}">
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.desc)}</p>
        ${s.price ? `<span class="price">${esc(s.price)}</span>` : ""}
      </article>`).join("")}
  </div>`;
    default:
      return `
  <div class="grid g3">
    ${items.map((s) => `
      <div class="card ${accentClass}">
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.desc)}</p>
        ${s.price ? `<span class="price">${esc(s.price)}</span>` : ""}
      </div>`).join("")}
  </div>`;
  }
}

const servicesHtml = (c: SiteContent, cards: CardStyle) =>
  sec("services", "What we do", "Services", offerList(c.services, cards, ""));

const specialsHtml = (c: SiteContent, cards: CardStyle) =>
  sec("specials", "Specials & offers", "This month", offerList(c.specials, cards, "accent-edge"));

/** Gallery: mosaic and ledger don't suit photographs, so those fall to
 *  the two arrangements that do. */
function galleryHtml(c: SiteContent, cards: CardStyle): string {
  const inner =
    cards === "mosaic"
      ? `
  <div class="mosaic shots">
    ${c.gallery.map((g, i) => `
      <figure class="shot ${i === 0 ? "lead" : ""}">
        <img src="${safeImageSrc(g.src)}" alt="${esc(g.caption)}" loading="lazy" onerror="this.closest('figure').classList.add('noimg')">
        <figcaption>${esc(g.caption)}</figcaption>
      </figure>`).join("")}
  </div>`
      : cards === "row"
        ? `
  <div class="rows shots">
    ${c.gallery.map((g) => `
      <figure class="shot wide">
        <img src="${safeImageSrc(g.src)}" alt="${esc(g.caption)}" loading="lazy" onerror="this.closest('figure').classList.add('noimg')">
        <figcaption>${esc(g.caption)}</figcaption>
      </figure>`).join("")}
  </div>`
        : `
  <div class="grid g3">
    ${c.gallery.map((g) => `
      <figure class="shot">
        <img src="${safeImageSrc(g.src)}" alt="${esc(g.caption)}" loading="lazy" onerror="this.closest('figure').classList.add('noimg')">
        <figcaption>${esc(g.caption)}</figcaption>
      </figure>`).join("")}
  </div>`;
  return sec("gallery", "The work", "Gallery", inner);
}

const aboutHtml = (c: SiteContent) => sec("about", "About us", "Our story", `
  <div class="split">
    <p class="lead">${esc(c.about)}</p>
    <div class="card solid">
      <h3>Why folks choose us</h3>
      <ul class="ticks">
        <li>Privately owned — you talk to the owner</li>
        <li>Years of repeat customers</li>
        <li>Straight prices, no surprises</li>
        <li>We answer our phone</li>
      </ul>
    </div>
  </div>`);

function reviewsHtml(c: SiteContent, cards: CardStyle): string {
  const inner =
    cards === "ledger" || cards === "stack"
      ? `
  <div class="stack">
    ${c.testimonials.map((r) => `
      <blockquote class="card review stack-card">
        <span class="st">${stars(r.stars)}</span>
        <p>${esc(r.text)}</p>
        <footer>— ${esc(r.name)}</footer>
      </blockquote>`).join("")}
  </div>`
      : `
  <div class="grid g3">
    ${c.testimonials.map((r) => `
      <blockquote class="card review">
        <span class="st">${stars(r.stars)}</span>
        <p>${esc(r.text)}</p>
        <footer>— ${esc(r.name)}</footer>
      </blockquote>`).join("")}
  </div>`;
  return sec("reviews", "Word of mouth", "Reviews", inner);
}

const faqHtml = (c: SiteContent) => sec("faq", "Questions, answered", "FAQ", `
  <div class="faqs">
    ${c.faqs.map((f) => `
      <details class="card faq">
        <summary>${esc(f.q)}</summary>
        <p>${esc(f.a)}</p>
      </details>`).join("")}
  </div>`);

function teamHtml(c: SiteContent, cards: CardStyle): string {
  const inner =
    cards === "row" || cards === "ledger"
      ? `
  <div class="rows">
    ${c.team.map((m) => `
      <article class="card row-card">
        <span class="avatar">${esc(m.name.slice(0, 1))}</span>
        <div class="row-main">
          <h3>${esc(m.name)}</h3>
          <p class="muted">${esc(m.role)}</p>
        </div>
      </article>`).join("")}
  </div>`
      : `
  <div class="grid g3">
    ${c.team.map((m) => `
      <div class="card center">
        <div class="avatar">${esc(m.name.slice(0, 1))}</div>
        <h3>${esc(m.name)}</h3>
        <p class="muted">${esc(m.role)}</p>
      </div>`).join("")}
  </div>`;
  return sec("team", "The people", "Team", inner);
}

const newsHtml = (c: SiteContent) => sec("news", "News & notes", "Happening now", `
  <div class="grid g2">
    ${c.news.map((n) => `
      <article class="card">
        <p class="kicker">${esc(n.date)}</p>
        <h3>${esc(n.title)}</h3>
        <p>${esc(n.excerpt)}</p>
      </article>`).join("")}
  </div>`);

const contactHtml = (c: SiteContent, includeForm = false, includeMap = false) => sec("contact", "Come see us", "Contact", `
  <div class="split">
    <div class="card solid">
      <h3>${esc(c.businessName)}</h3>
      <p>${esc(c.address)}</p>
      ${includeMap && hasAddress(c.address) ? `<p><a data-map-directions href="${esc(directionsHref(c.address))}" target="_blank" rel="noopener noreferrer">Get directions</a></p>` : ""}
      <p>${hasPhone(c.phone) ? `<a href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a>` : esc(c.phone)}</p>
      ${hasEmail(c.email) ? `<p><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : ""}
      <table class="hours">
        ${c.hours.map((h) => `<tr><td>${esc(h.days)}</td><td>${esc(h.time)}</td></tr>`).join("")}
      </table>
    </div>
    ${includeForm ? `<form class="card solid" action="mailto:${esc(c.email)}" method="post" enctype="text/plain" data-contact-form>
      <h3>Send a message</h3>
      <label>Name <input name="name" required placeholder="Your name"></label>
      <label>Phone <input name="phone" placeholder="(555) 555-5555"></label>
      <label>Message <textarea name="message" rows="4" required placeholder="How can we help?"></textarea></label>
      <button class="btn" type="submit">Send it</button>
      <p class="contact-status" role="status" aria-live="polite"></p>
    </form>` : ""}
  </div>`);

function contactJs(email: string, businessName: string): string {
  return `<script data-forge-contact>
(function(){
  var form=document.querySelector('[data-contact-form]');
  if(!form)return;
  var recipient=${scriptJson(email)},business=${scriptJson(businessName)};
  function value(name){var field=form.querySelector('[name="'+name+'"]');return field?field.value:'';}
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var btn=form.querySelector('button[type="submit"]');
    var status=form.querySelector('.contact-status');
    if(btn){btn.disabled=true;btn.textContent='Sending...';}
    fetch('/api/leads/submit',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:value('name'),phone:value('phone'),email:recipient,message:value('message'),site:business})})
      .then(function(r){if(!r.ok)throw new Error('delivery-failed');form.innerHTML='<div style="padding:1.5rem;text-align:center"><h3>Message saved</h3><p>Thanks. Your note is saved, but it has not been emailed to the business yet. Please call them directly.</p></div>';})
      .catch(function(){
        if(!recipient){if(btn){btn.disabled=false;btn.textContent='Send it';}if(status)status.textContent='We could not send your message. Please try again.';return;}
        var subject=encodeURIComponent('Inquiry from '+value('name'));
        var body=encodeURIComponent(value('message')+' — '+value('name')+', '+value('phone'));
        location.href='mailto:'+encodeURIComponent(recipient)+'?subject='+subject+'&body='+body;
        if(btn){btn.disabled=false;btn.textContent='Send it';}
        if(status)status.textContent='Your email app should open with the message ready to send.';
      });
  });
})();
</script>`;
}

function sectionFor(id: PageId, t: Theme, c: SiteContent): string {
  const { cards } = layoutOf(t);
  switch (id) {
    case "home": return "";
    case "services": return servicesHtml(c, cards);
    case "about": return aboutHtml(c);
    case "gallery": return galleryHtml(c, cards);
    case "reviews": return reviewsHtml(c, cards);
    case "specials": return specialsHtml(c, cards);
    case "faq": return faqHtml(c);
    case "team": return teamHtml(c, cards);
    case "news": return newsHtml(c);
    case "contact": return contactHtml(c);
  }
}

/* ── navigation ───────────────────────────────────────────────────── */

const NAVS: Record<NavStyle, (p: {
  brand: string; brandHref: string; links: string; phone: string; telHref: string; address: string;
}) => string> = {
  bar: ({ brand, brandHref, links, phone, telHref }) => `
<header class="top nav-bar">
  <div class="wrap nav">
    <a class="brand" href="${brandHref}" data-nav="home">${brand}</a>
    <nav class="links">${links}</nav>
    <a class="btn small" href="${telHref}">${phone}</a>
  </div>
</header>`,
  pill: ({ brand, brandHref, links, phone, telHref }) => `
<header class="top nav-pill">
  <div class="wrap nav">
    <a class="brand" href="${brandHref}" data-nav="home">${brand}</a>
    <nav class="links pillbox">${links}</nav>
    <a class="btn small" href="${telHref}">${phone}</a>
  </div>
</header>`,
  topline: ({ brand, brandHref, links, phone, address, telHref }) => `
<header class="top nav-topline">
  <div class="wrap topline">
    <span>${address}</span>
    <a href="${telHref}">${phone}</a>
  </div>
  <div class="wrap nav">
    <a class="brand" href="${brandHref}" data-nav="home">${brand}</a>
    <nav class="links">${links}</nav>
    <a class="btn small" href="${telHref}">Call</a>
  </div>
</header>`,
  rule: ({ brand, brandHref, links, phone, telHref }) => `
<header class="top nav-rule">
  <div class="wrap nav stacked-nav">
    <a class="brand" href="${brandHref}" data-nav="home">${brand}</a>
    <nav class="links">${links}</nav>
    <a class="btn small" href="${telHref}">${phone}</a>
  </div>
</header>`,
};

/* ── assemble ─────────────────────────────────────────────────────── */

const SECTION_FEATURE: Partial<Record<PageId, string>> = { gallery: "gallery", reviews: "testimonials", faq: "faq" };
const RENDERABLE_FEATURES = new Set(FEATURE_CLOSET.filter((feature) => featurePrice(feature).orderable).map((feature) => feature.id));

export function renderSite(t: Theme, c: SiteContent, opts: RenderOpts): string {
  const layout = layoutOf(t);
  const plan = planPages(opts.pageCount, layout.order);
  const selectedFeatures = new Set(opts.features ?? DEFAULT_FEATURES);
  const enabled = (id: string) => RENDERABLE_FEATURES.has(id) && selectedFeatures.has(id);
  const allowed = (id: PageId) => !SECTION_FEATURE[id] || enabled(SECTION_FEATURE[id]!);
  const section = (id: PageId) => !allowed(id) ? "" : id === "contact" ? contactHtml(c, enabled("lead-form"), enabled("map")) : sectionFor(id, t, c);
  // A capability is a block, not a page purchase. Keep every page and URL
  // in the purchased plan even when its optional block is switched off.
  const pageBody = (id: PageId) => allowed(id) ? section(id) :
    `<section class="sec" data-fm-page-summary="${id}"><div class="wrap"><p class="lead">${esc(c.intro)}</p><a class="btn" href="${opts.onlyPage ? "contact.html" : "#contact"}" data-nav="contact">Contact ${esc(c.businessName)}</a></div></section>`;
  // Selected optional blocks outside the page package still appear on Home.
  const homeExtras = opts.features === undefined || opts.pageCount === 1 ? "" :
    (["gallery", "reviews", "faq"] as PageId[]).filter(id => allowed(id) && !plan.includes(id)).map(section).join("");
  const single = plan.length === 1;
  const physical = !!opts.onlyPage; // one .html file per page (zip export)

  // Which pages render, and what their nav links point at.
  const fileFor = (id: PageId) => (plan.indexOf(id) === 0 ? "index.html" : `${id}.html`);
  /* 1-page sites are one document no matter how they're exported, so their
   * links are always in-page jumps — pointing them at services.html produced
   * links that went nowhere. */
  const hrefFor = (id: PageId) => (single ? `#sec-${id}` : physical ? fileFor(id) : `#${id}`);
  const contactHref = hrefFor("contact");
  const socialTitle = opts.social?.title?.trim() || `${c.businessName} — ${c.industry} in ${town(c)}`;
  const socialDescription = opts.social?.description?.trim() || `${c.tagline} ${c.businessName}${isPlaceholder(c.address) ? "" : `, ${c.address}`}.`;
  const socialImage = opts.social?.image?.trim() || t.image;
  const canonicalUrl = opts.social?.canonicalUrl?.trim() || "";
  const campaign = opts.social?.campaign?.trim() || "website-share";

  const navIds = single
    ? (["services", "gallery", "about", "contact"] as PageId[]).filter(allowed)
    : plan.filter((p) => p !== "home");

  const navLinks = navIds.map((p) => `<a href="${hrefFor(p)}" data-nav="${p}">${LABEL[p]}</a>`).join("");

  /* The one-page scroll tells the story in the theme's order, not the
   * house order — a diner leads with the menu, a law office with the story. */
  const scrollSections = single ? orderedSections(layout.order) : SECTION_ORDER;

  let bodyPages: string;
  if (physical) {
    const p = opts.onlyPage!;
    bodyPages =
      p === "home"
        ? `${heroHtml(t, c, contactHref)}${introHtml(t, c)}${homeExtras}${single ? scrollSections.map(section).join("") : ""}`
        : `${heroLite(t, c, LABEL[p])}${pageBody(p)}`;
  } else if (single) {
    bodyPages =
      heroHtml(t, c, contactHref) +
      introHtml(t, c) +
      scrollSections.map(section).join("");
  } else {
    bodyPages = plan
      .map((p) =>
        p === "home"
          ? `<div data-page="home">${heroHtml(t, c, contactHref)}${introHtml(t, c)}${homeExtras}</div>`
          : `<div data-page="${p}" hidden>${heroLite(t, c, LABEL[p])}${pageBody(p)}</div>`
      )
      .join("\n");
  }

  const header = NAVS[layout.nav]({
    brand: esc(c.businessName),
    brandHref: physical && !single ? "index.html" : single ? "#sec-home" : "#home",
    links: navLinks,
    phone: esc(c.phone),
    telHref: hasPhone(c.phone) ? `tel:${esc(tel(c.phone))}` : contactHref,
    address: esc(c.address),
  });

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'self'; object-src 'none'">
<title>${esc(socialTitle)}</title>
<meta name="description" content="${esc(socialDescription)}">
${canonicalUrl ? `<link rel="canonical" href="${esc(canonicalUrl)}">` : ""}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(socialTitle)}">
<meta property="og:description" content="${esc(socialDescription)}">
<meta property="og:image" content="${esc(socialImage)}">
<meta property="og:url" content="${esc(canonicalUrl)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(socialTitle)}">
<meta name="twitter:description" content="${esc(socialDescription)}">
<meta name="twitter:image" content="${esc(socialImage)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${fam(t.fonts.display)}:wght@500;600;700;800&family=${fam(t.fonts.body)}:wght@400;500;600&display=swap" rel="stylesheet">
<style>${css(t)}</style>
</head>
<body class="r-${layout.rhythm} hero-${layout.hero} nav-${layout.nav} cards-${layout.cards}">
${opts.factReviewed ? "" : `<aside data-fm-draft-note role="note" style="position:sticky;top:0;z-index:9999;padding:12px 18px;background:#fff4d6;color:#3f2600;border-bottom:3px solid #b45309;font:700 13px/1.45 system-ui,sans-serif;text-align:center">DRAFT CONTENT — template and generated business details may be inaccurate. Verify or remove every price, hour, service, credential, review, contact detail, and other claim before publication. This notice is not a verification.</aside>`}
${header}
<main>
${bodyPages}
</main>
<footer class="foot">
  <div class="wrap foot-in">
    <div>
      <p class="brand-foot">${esc(c.businessName)}</p>
      <p>${esc(c.address)} · ${hasPhone(c.phone) ? `<a href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a>` : esc(c.phone)}</p>
    </div>
    <p class="built">Site built with <strong>Forge Mode</strong></p>
  </div>
</footer>
${enabled("social-share") ? `<button class="fm-share-trigger" type="button" aria-haspopup="dialog" aria-controls="fm-share-drawer">Share</button>
<div class="fm-share-backdrop" id="fm-share-drawer" hidden>
  <section class="fm-share-drawer" role="dialog" aria-modal="true" aria-labelledby="fm-share-title">
    <button class="fm-share-close" type="button" aria-label="Close share menu">×</button>
    <p class="fm-share-kicker">Help this business grow</p>
    <h2 id="fm-share-title">Share ${esc(c.businessName)}</h2>
    <p>Choose a channel. Campaign links are tagged so visits can be measured without claiming a share became a visit.</p>
    <div class="fm-share-grid">
      <button type="button" data-share="native">Share from this device</button>
      <button type="button" data-share="copy">Copy campaign link</button>
      <a data-share="email" href="#">Email</a><a data-share="linkedin" href="#" target="_blank" rel="noopener">LinkedIn</a>
      <a data-share="x" href="#" target="_blank" rel="noopener">X</a><a data-share="facebook" href="#" target="_blank" rel="noopener">Facebook</a>
      <a data-share="whatsapp" href="#" target="_blank" rel="noopener">WhatsApp</a>
    </div>
    <p class="fm-share-status" role="status" aria-live="polite"></p>
  </section>
</div>
` : ""}
${enabled("lead-form") ? contactJs(c.email, c.businessName) : ""}
${!physical ? routerJs() : ""}
${enabled("social-share") ? shareJs(socialTitle, socialDescription, campaign) : ""}
${opts.edit ? bridgeJs() : ""}
</body>
</html>`;

}

function shareJs(title: string, description: string, campaign: string): string {
  return `<script data-forge-share>
(function(){
  var trigger=document.querySelector('.fm-share-trigger'),backdrop=document.querySelector('.fm-share-backdrop');
  if(!trigger||!backdrop)return;
  var close=backdrop.querySelector('.fm-share-close'),status=backdrop.querySelector('.fm-share-status');
  function campaignUrl(){
    var u;
    try{u=new URL(location.href);if(u.protocol==='about:')u=new URL('https://example.com/');}catch(e){u=new URL('https://example.com/');}
    u.searchParams.set('utm_source','share');u.searchParams.set('utm_medium','referral');u.searchParams.set('utm_campaign',${scriptJson(campaign)});return u.href;
  }
  function setLinks(){var u=campaignUrl(),t=${scriptJson(title)},d=${scriptJson(description)};
    var links={email:'mailto:?subject='+encodeURIComponent(t)+'&body='+encodeURIComponent(d+' '+u),linkedin:'https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(u),x:'https://twitter.com/intent/tweet?text='+encodeURIComponent(t)+'&url='+encodeURIComponent(u),facebook:'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(u),whatsapp:'https://wa.me/?text='+encodeURIComponent(t+' '+u)};
    Object.keys(links).forEach(function(k){var a=backdrop.querySelector('[data-share="'+k+'"]');if(a)a.href=links[k];});
  }
  function open(){setLinks();backdrop.hidden=false;document.body.classList.add('fm-share-open');close.focus();}
  function shut(){backdrop.hidden=true;document.body.classList.remove('fm-share-open');trigger.focus();}
  trigger.addEventListener('click',function(){var data={title:${scriptJson(title)},text:${scriptJson(description)},url:campaignUrl()};if(navigator.share){navigator.share(data).then(function(){status.textContent='Share sheet closed. Visits are measured separately.';}).catch(function(e){if(e&&e.name!=='AbortError')open();});}else open();});
  close.addEventListener('click',shut);backdrop.addEventListener('click',function(e){if(e.target===backdrop)shut();});
  backdrop.querySelector('[data-share="native"]').addEventListener('click',function(){if(navigator.share)navigator.share({title:${scriptJson(title)},text:${scriptJson(description)},url:campaignUrl()});else status.textContent='Device sharing is not available here. Choose a channel below.';});
  backdrop.querySelector('[data-share="copy"]').addEventListener('click',function(){var u=campaignUrl();if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(function(){status.textContent='Campaign link copied.';});else{var x=document.createElement('textarea');x.value=u;document.body.appendChild(x);x.select();document.execCommand('copy');x.remove();status.textContent='Campaign link copied.';}});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!backdrop.hidden)shut();});
})();
</script>`;
}

function routerJs(): string {
  /* Page/section navigation that works everywhere: on a real URL the browser
   * does the jump itself; inside the studio's srcdoc preview (which inherits
   * the parent address and can't navigate its own hash) we do it by hand.  */
  return `<script>
(function(){
  var inFrame=(location.protocol==='about:')||(window.self!==window.top);
  var pages=document.querySelectorAll('[data-page]');
  function show(id){
    var ok=false;
    pages.forEach(function(p){var on=p.getAttribute('data-page')===id;p.hidden=!on;if(on)ok=true;});
    if(!ok){id='home';pages.forEach(function(p){p.hidden=p.getAttribute('data-page')!=='home';});}
    mark(id);
    try{window.scrollTo(0,0);}catch(e){}
    return id;
  }
  function mark(id){
    document.querySelectorAll('.links a,[data-nav]').forEach(function(a){
      a.classList.toggle('active',a.getAttribute('data-nav')===id);
    });
  }
  function fromHash(){var h=(location.hash||'').replace(/^#/,'').replace(/^#sec-/,'');return h||'home';}
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a[data-nav]'):null;
    if(!a)return;
    var href=a.getAttribute('href')||'';
    if(href.charAt(0)!=='#')return;
    e.preventDefault();
    var id=href.replace(/^#/,'').replace(/^#sec-/,'');
    if(pages.length){show(id);return;}
    var target=document.getElementById(href.replace(/^#/,''))||document.querySelector('[data-fm-sec="'+id+'"]');
    if(target&&target.scrollIntoView)target.scrollIntoView({behavior:'smooth',block:'start'});
    mark(id);
  },false);
  window.addEventListener('hashchange',function(){if(pages.length)show(fromHash());});
  if(pages.length)show(inFrame?'home':fromHash());
})();
</script>`;
}

/** Forge Mode selection bridge — injected in the studio preview. It stays
 *  INERT until the studio turns Forge Mode on, so the preview behaves like a
 *  real website (links, menus, forms) while editing is off.                */
function bridgeJs(): string {
  return `<script data-forge-bridge>
(function(){
  var edit=false;
  function send(m){try{parent.postMessage(Object.assign({forge:'site'},m),'*');}catch(e){}}
  window.addEventListener('message',function(e){
    var d=e&&e.data;
    if(!d||d.forge!=='studio')return;
    if(d.type==='edit'){
      edit=!!d.on;
      document.documentElement.classList.toggle('fm-edit',edit);
      send({type:'edit-state',on:edit});
    }
  });
  document.addEventListener('click',function(e){
    if(!edit)return;
    var el=e.target.closest?e.target.closest('a,button,summary'):null;
    if(el){e.preventDefault();}
    e.stopPropagation();
    var n=e.target;
    while(n&&n!==document.body){
      if(n.matches&&n.matches('h1,h2,h3,h4,p,a,button,li,summary,figcaption,span,td,th,blockquote,label'))break;
      n=n.parentElement;
    }
    if(!n||n===document.body)return;
    e.preventDefault();
    document.querySelectorAll('[data-fm-sel]').forEach(function(x){x.removeAttribute('data-fm-sel');});
    n.setAttribute('data-fm-sel','1');
    send({type:'select',tag:n.tagName,text:(n.innerText||'').slice(0,240),cls:String(n.className)});
  },true);
  document.addEventListener('mouseover',function(e){
    if(!edit)return;
    document.querySelectorAll('[data-fm-hov]').forEach(function(x){x.removeAttribute('data-fm-hov');});
    var el=e.target;
    if(el&&el.setAttribute)el.setAttribute('data-fm-hov','1');
  },true);
  send({type:'ready'});
})();
</script>`;
}

/* ── stylesheet ───────────────────────────────────────────────────── */

function css(t: Theme): string {
  const p = t.palette;
  const layout = layoutOf(t);
  return `
:root{--bg:${p.bg};--surface:${p.surface};--text:${p.text};--muted:${p.muted};--accent:${p.accent};--on-accent:${p.onAccent};--dark:${p.dark};--on-dark:${p.onDark};--radius:${t.radius};--display:'${t.fonts.display}',sans-serif;--body:'${t.fonts.body}',sans-serif;}
*{box-sizing:border-box;margin:0}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--text);font-family:var(--body);line-height:1.6}
img{max-width:100%;display:block}
a{color:inherit}
.wrap{max-width:1080px;margin:0 auto;padding:0 24px}
h1,h2,h3{font-family:var(--display);line-height:1.12;letter-spacing:.01em}
h1{font-size:clamp(2.4rem,6vw,4.4rem);font-weight:700}
h2{font-size:clamp(1.7rem,3.6vw,2.6rem);margin:.2em 0 .9em}
h3{font-size:1.15rem;margin-bottom:.4em}
.kicker{font-family:var(--body);text-transform:uppercase;letter-spacing:.18em;font-size:.72rem;font-weight:600;color:var(--accent);margin-bottom:.6rem}
.muted{color:var(--muted)}
.lead{font-size:1.12rem;max-width:56ch}
.top{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid color-mix(in srgb,var(--text) 10%,transparent)}
.nav{display:flex;align-items:center;gap:18px;padding:14px 24px;justify-content:space-between}
.brand{font-family:var(--display);font-weight:700;font-size:1.15rem;text-decoration:none;letter-spacing:.02em}
.links{display:flex;gap:18px;flex-wrap:wrap}
.links a{text-decoration:none;font-size:.92rem;font-weight:500;color:var(--muted)}
.links a:hover,.links a.active{color:var(--accent)}
.btn{display:inline-block;background:var(--accent);color:var(--on-accent);padding:.72em 1.4em;border-radius:var(--radius);text-decoration:none;font-weight:600;border:0;font-size:1rem;cursor:pointer;font-family:var(--body)}
.btn.ghost{background:transparent;color:var(--on-dark);border:1px solid color-mix(in srgb,var(--on-dark) 45%,transparent)}
.btn.small{padding:.45em 1em;font-size:.85rem}
.hero{position:relative;min-height:78vh;display:flex;align-items:center;overflow:hidden;color:var(--on-dark)}
.hero.lite{min-height:34vh}
.hero-bg{position:absolute;inset:0;background-size:cover;background-position:center}
.hero-veil{position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--dark) 55%,transparent),color-mix(in srgb,var(--dark) 88%,transparent))}
.hero-in{position:relative;padding:96px 24px 72px}
.tagline{font-size:clamp(1.05rem,2.2vw,1.5rem);max-width:34ch;margin:.6em 0 1.4em;opacity:.92}
.hero-cta{display:flex;gap:12px;flex-wrap:wrap}
.sec{padding:72px 0}
.split{display:grid;grid-template-columns:1.4fr 1fr;gap:40px;align-items:start}
.grid{display:grid;gap:20px}
.g3{grid-template-columns:repeat(3,1fr)}
.g2{grid-template-columns:repeat(2,1fr)}
@media(max-width:900px){.g3{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){.g3,.g2{grid-template-columns:1fr}}
.card{background:var(--surface);border:1px solid color-mix(in srgb,var(--text) 9%,transparent);border-radius:var(--radius);padding:24px}
.card.solid{background:var(--surface)}
.card.center{text-align:center}
.card.accent-edge{border-top:3px solid var(--accent)}
.price{display:inline-block;margin-top:10px;font-weight:700;color:var(--accent);font-family:var(--display)}
.chips{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.chip{border:1px solid color-mix(in srgb,var(--accent) 55%,transparent);color:var(--accent);padding:.4em 1em;border-radius:999px;font-size:.85rem;font-weight:600}
.shot{border-radius:var(--radius);overflow:hidden;background:var(--surface);border:1px solid color-mix(in srgb,var(--text) 9%,transparent)}
.shot img{aspect-ratio:4/3;object-fit:cover;width:100%}
.shot.noimg img{visibility:hidden}
.shot figcaption{padding:10px 14px;font-size:.85rem;color:var(--muted)}
.review p{margin:.5em 0}
.review footer{color:var(--muted);font-size:.9rem}
.st{color:var(--accent);letter-spacing:.15em}
.ticks{list-style:none;padding:0}
.ticks li{padding:.35em 0 .35em 1.4em;position:relative}
.ticks li:before{content:"✓";position:absolute;left:0;color:var(--accent);font-weight:700}
.faqs{display:grid;gap:12px;max-width:760px}
.faq summary{cursor:pointer;font-weight:600;font-family:var(--display)}
.faq p{margin-top:.6em;color:var(--muted)}
.avatar{width:64px;height:64px;border-radius:50%;background:var(--accent);color:var(--on-accent);display:flex;align-items:center;justify-content:center;font-family:var(--display);font-size:1.6rem;margin:0 auto 12px}
.hours{width:100%;border-collapse:collapse;margin-top:12px}
.hours td{padding:.4em 0;border-bottom:1px solid color-mix(in srgb,var(--text) 8%,transparent);font-size:.92rem}
.hours td:last-child{text-align:right;color:var(--muted)}
form label{display:block;margin:.8em 0;font-size:.9rem;font-weight:600}
form input,form textarea{width:100%;margin-top:.3em;padding:.65em .8em;border-radius:var(--radius);border:1px solid color-mix(in srgb,var(--text) 18%,transparent);background:var(--bg);color:var(--text);font-family:var(--body);font-size:.95rem}
.foot{background:var(--dark);color:var(--on-dark);padding:48px 0;margin-top:0}
.foot-in{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;align-items:center}
.brand-foot{font-family:var(--display);font-weight:700;font-size:1.2rem}
.foot a{color:var(--accent)}
.built{font-size:.8rem;opacity:.75}
.fm-share-trigger{position:fixed;right:20px;bottom:20px;z-index:40;border:0;border-radius:999px;padding:12px 20px;background:var(--accent);color:var(--on-accent);font:700 .9rem var(--body);box-shadow:0 12px 30px color-mix(in srgb,var(--dark) 28%,transparent);cursor:pointer}
.fm-share-backdrop{position:fixed;inset:0;z-index:60;background:color-mix(in srgb,var(--dark) 72%,transparent);padding:20px;display:grid;place-items:end center}
.fm-share-backdrop[hidden]{display:none}.fm-share-open{overflow:hidden}
.fm-share-drawer{width:min(560px,100%);background:var(--bg);color:var(--text);border-radius:calc(var(--radius) + 8px);padding:28px;position:relative;box-shadow:0 24px 80px rgba(0,0,0,.35)}
.fm-share-drawer h2{margin:.15em 0 .35em}.fm-share-drawer>p{color:var(--muted)}.fm-share-kicker{font-size:.72rem;text-transform:uppercase;letter-spacing:.16em;color:var(--accent)!important;font-weight:700}.fm-share-close{position:absolute;right:18px;top:14px;border:0;background:transparent;color:var(--text);font-size:1.8rem;cursor:pointer}
.fm-share-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px}.fm-share-grid a,.fm-share-grid button{border:1px solid color-mix(in srgb,var(--text) 15%,transparent);border-radius:10px;padding:11px;background:var(--surface);color:var(--text);font:600 .9rem var(--body);text-align:center;text-decoration:none;cursor:pointer}.fm-share-grid a:hover,.fm-share-grid button:hover{border-color:var(--accent);color:var(--accent)}.fm-share-status{min-height:1.5em;margin-top:14px;font-size:.82rem}
${layoutCss(layout)}
@media(max-width:820px){
  .split{grid-template-columns:1fr}
  .nav{flex-wrap:wrap;gap:10px}
  .links{display:flex;flex-wrap:nowrap;gap:12px;width:100%;overflow-x:auto;white-space:nowrap;padding:0 0 8px;scrollbar-width:thin}
  .links a{flex:0 0 auto;font-size:.82rem}
  .nav-pill .nav{border-radius:18px}
  .nav-rule .links{justify-content:flex-start}
}
[data-fm-sel]{outline:2px solid #ff4d12!important;outline-offset:2px}
[data-fm-hov]{outline:1px dashed color-mix(in srgb,#ff4d12 70%,transparent);outline-offset:2px}
html.fm-edit [data-fm-hov]{cursor:crosshair}
html.fm-edit a,html.fm-edit button,html.fm-edit summary{cursor:crosshair}
`;
}

/** Everything that differs between layouts. Kept in one place so the base
 *  sheet above stays readable and a new axis is a new block, not a rewrite. */
function layoutCss(layout: Required<ThemeLayout>): string {
  const hero: Record<HeroStyle, string> = {
    fullbleed: "",
    split: `
.hero.split:not(.lite){min-height:auto;background:var(--bg);color:var(--text);padding:72px 0 64px}
.hero-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:48px;align-items:center}
.hero.split:not(.lite) .tagline{opacity:1;color:var(--muted)}
.hero.split:not(.lite) .btn.ghost{color:var(--text);border-color:color-mix(in srgb,var(--text) 30%,transparent)}
.hero-plate{border-radius:var(--radius);overflow:hidden;border:1px solid color-mix(in srgb,var(--text) 10%,transparent);box-shadow:0 24px 60px color-mix(in srgb,var(--dark) 22%,transparent)}
.hero-plate img{aspect-ratio:4/5;object-fit:cover;width:100%}
@media(max-width:820px){.hero-grid{grid-template-columns:1fr}.hero-plate img{aspect-ratio:4/3}}`,
    centered: `
.hero.centered:not(.lite) .hero-in{text-align:center;display:flex;flex-direction:column;align-items:center}
.hero.centered:not(.lite) .tagline.mid{max-width:44ch}
.hero.centered:not(.lite) .hero-cta{justify-content:center}
.hero-town{font-family:var(--display);letter-spacing:.28em;text-transform:uppercase;font-size:.78rem;opacity:.8;margin-bottom:1.6rem}`,
    band: `
.hero.band:not(.lite){min-height:auto;background:var(--dark);padding:64px 0}
.band-in{display:grid;grid-template-columns:1.15fr .85fr;gap:44px;align-items:center}
.band-shot{height:280px;border-radius:var(--radius);background-size:cover;background-position:center;border:1px solid color-mix(in srgb,var(--on-dark) 14%,transparent)}
@media(max-width:820px){.band-in{grid-template-columns:1fr}.band-shot{height:200px}}`,
    type: `
.hero.type:not(.lite){min-height:auto;background:var(--bg);color:var(--text);padding:96px 0 0;flex-direction:column;align-items:stretch}
.hero.type:not(.lite) .display-xl{font-size:clamp(3rem,10vw,7.5rem);letter-spacing:-.02em;line-height:.95}
.hero.type:not(.lite) .tagline{opacity:1;color:var(--muted);font-size:clamp(1.1rem,2.4vw,1.6rem)}
.hero.type:not(.lite) .btn.ghost{color:var(--text);border-color:color-mix(in srgb,var(--text) 30%,transparent)}
.ticker{border-top:1px solid color-mix(in srgb,var(--text) 12%,transparent);border-bottom:1px solid color-mix(in srgb,var(--text) 12%,transparent);overflow:hidden;margin-top:56px}
.ticker-run{display:flex;gap:28px;padding:14px 0;white-space:nowrap;font-family:var(--display);text-transform:uppercase;letter-spacing:.16em;font-size:.82rem;color:var(--muted);animation:tick 32s linear infinite}
.ticker-run i{color:var(--accent);font-style:normal}
@keyframes tick{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){.ticker-run{animation:none;flex-wrap:wrap;white-space:normal}}`,
  };

  const nav: Record<NavStyle, string> = {
    bar: "",
    pill: `
.nav-pill{background:transparent;border-bottom:0;padding-top:14px;backdrop-filter:none}
.nav-pill .nav{background:var(--surface);border:1px solid color-mix(in srgb,var(--text) 10%,transparent);border-radius:999px;padding:10px 18px;box-shadow:0 12px 30px color-mix(in srgb,var(--dark) 14%,transparent)}
.nav-pill .pillbox{gap:6px}
.nav-pill .pillbox a{padding:.4em .9em;border-radius:999px}
.nav-pill .pillbox a:hover,.nav-pill .pillbox a.active{background:color-mix(in srgb,var(--accent) 16%,transparent);color:var(--accent)}`,
    topline: `
.nav-topline{backdrop-filter:none;background:var(--bg)}
.topline{display:flex;justify-content:space-between;gap:18px;padding:8px 24px;font-size:.78rem;color:var(--muted);border-bottom:1px solid color-mix(in srgb,var(--text) 8%,transparent);text-transform:uppercase;letter-spacing:.12em}
.topline a{text-decoration:none;color:var(--accent);font-weight:600}
.nav-topline .nav{border-top:0}`,
    rule: `
.nav-rule{backdrop-filter:none;background:var(--bg);border-bottom:0}
.nav-rule .stacked-nav{flex-direction:column;gap:12px;text-align:center;padding:22px 24px 0}
.nav-rule .brand{font-size:1.5rem}
.nav-rule .links{border-top:1px solid color-mix(in srgb,var(--text) 12%,transparent);border-bottom:1px solid color-mix(in srgb,var(--text) 12%,transparent);padding:10px 0;width:100%;justify-content:center;letter-spacing:.1em;text-transform:uppercase;font-size:.76rem}`,
  };

  const cards: Record<CardStyle, string> = {
    grid: "",
    ledger: `
.ledger{list-style:none;padding:0;counter-reset:l}
.ledger-row{display:grid;grid-template-columns:auto 1fr auto;gap:20px;align-items:baseline;padding:22px 0;border-bottom:1px solid color-mix(in srgb,var(--text) 10%,transparent)}
.ledger-row:first-child{border-top:1px solid color-mix(in srgb,var(--text) 10%,transparent)}
.ledger-n{font-family:var(--display);color:var(--accent);font-size:.9rem;letter-spacing:.1em}
.ledger-main h3{margin-bottom:.2em}
.ledger-main p{color:var(--muted);font-size:.95rem}
.ledger-price{font-family:var(--display);font-weight:700;color:var(--accent);white-space:nowrap}
@media(max-width:640px){.ledger-row{grid-template-columns:auto 1fr}.ledger-price{grid-column:2}}`,
    stack: `
.stack{display:grid;gap:14px;max-width:820px}
.stack-card{border-left:4px solid var(--accent);border-radius:0 var(--radius) var(--radius) 0;display:grid;grid-template-columns:1fr auto;gap:16px;align-items:start}
.stack-card p{color:var(--muted)}
.stack-card .price{margin-top:0;align-self:center}`,
    row: `
.rows{display:grid;gap:12px}
.row-card{display:grid;grid-template-columns:auto 1fr auto;gap:18px;align-items:center;padding:18px 22px}
.row-mark{width:10px;height:10px;border-radius:2px;background:var(--accent);display:block}
.row-main h3{margin-bottom:.15em}
.row-main p{color:var(--muted);font-size:.93rem}
.row-card .price{margin-top:0}
.row-card .avatar{margin:0;width:48px;height:48px;font-size:1.2rem}
@media(max-width:640px){.row-card{grid-template-columns:auto 1fr}.row-card .price{grid-column:2}}`,
    mosaic: `
.mosaic{display:grid;grid-template-columns:repeat(6,1fr);gap:16px}
.mosaic-cell{grid-column:span 2}
.mosaic-cell.lead{grid-column:span 6;background:color-mix(in srgb,var(--accent) 10%,var(--surface));border-color:color-mix(in srgb,var(--accent) 35%,transparent)}
.mosaic-cell.lead h3{font-size:1.6rem}
.mosaic.shots .shot{grid-column:span 2}
.mosaic.shots .shot.lead{grid-column:span 4}
.mosaic.shots .shot.lead img{aspect-ratio:16/9}
@media(max-width:900px){.mosaic-cell,.mosaic.shots .shot{grid-column:span 3}.mosaic-cell.lead,.mosaic.shots .shot.lead{grid-column:span 6}}
@media(max-width:640px){.mosaic-cell,.mosaic.shots .shot,.mosaic-cell.lead,.mosaic.shots .shot.lead{grid-column:span 6}}`,
  };

  const rhythm: Record<Rhythm, string> = {
    banded: `
.r-banded .sec:nth-of-type(even){background:var(--surface)}
.r-banded .sec:nth-of-type(even) .card{background:var(--bg)}`,
    plain: `
.r-plain .sec{background:var(--bg)}
.r-plain .card{box-shadow:0 10px 30px color-mix(in srgb,var(--dark) 8%,transparent)}`,
    ruled: `
.r-ruled .sec{background:var(--bg);border-top:1px solid color-mix(in srgb,var(--text) 10%,transparent)}
.r-ruled .sec:first-of-type{border-top:0}
.r-ruled .card{background:transparent;border:0;border-bottom:1px solid color-mix(in srgb,var(--text) 12%,transparent);border-radius:0;padding:18px 0}`,
  };

  const wide = `
.shots.wide .shot img,.rows.shots .shot img{aspect-ratio:16/7}
.rows.shots{gap:16px}`;

  return [hero[layout.hero], nav[layout.nav], cards[layout.cards], rhythm[layout.rhythm], wide]
    .filter(Boolean)
    .join("\n");
}

/** Zip export: one physical HTML file per page. */
export function renderMulti(t: Theme, c: SiteContent, pageCount: number, social?: SocialConfig, factReviewed = false, features?: readonly string[]): Record<string, string> {
  const plan = planPages(pageCount, layoutOf(t).order);
  const out: Record<string, string> = {};
  for (const p of plan) {
    out[plan.indexOf(p) === 0 ? "index.html" : `${p}.html`] = renderSite(t, c, {
      pageCount,
      onlyPage: p,
      social,
      factReviewed,
      features,
    });
  }
  return out;
}

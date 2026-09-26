import type { SiteContent, Theme } from "./types";

/* Renders a complete, standalone website from a theme + content.
 *  - 1 page  → long-scroll single page
 *  - 2–10    → hash-routed multi-page plan
 *  - onlyPage (internal) → one physical .html file for zip export
 *  - edit:true → injects the Forge Mode selection bridge            */

export interface RenderOpts {
  pageCount: number;
  edit?: boolean;
  onlyPage?: PageId;
}

export const PAGE_ORDER = [
  "home", "services", "about", "gallery", "reviews",
  "specials", "faq", "team", "news", "contact",
] as const;
export type PageId = (typeof PAGE_ORDER)[number];

export const LABEL: Record<PageId, string> = {
  home: "Home", services: "Services", about: "About", gallery: "Gallery",
  reviews: "Reviews", specials: "Specials", faq: "FAQ", team: "Team",
  news: "News", contact: "Contact",
};

export function planPages(pageCount: number): PageId[] {
  const n = Math.min(Math.max(pageCount, 1), 10);
  if (n === 1) return ["home"];
  const head = PAGE_ORDER.filter((p) => p !== "contact").slice(0, n - 1);
  return [...head, "contact"];
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fam = (f: string) => f.replace(/ /g, "+");
const tel = (s: string) => s.replace(/[^0-9+]/g, "");
const town = (c: SiteContent) => c.address.split(",").slice(-2).join(",").trim();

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

function heroHtml(t: Theme, c: SiteContent, contactHref: string): string {
  return `
<section class="hero" id="sec-home" data-fm-sec="hero">
  <div class="hero-bg" style="background-image:url('${t.image}')"></div>
  <div class="hero-veil"></div>
  <div class="wrap hero-in">
    <p class="kicker on-dark">${esc(c.industry)} — ${esc(town(c))}</p>
    <h1>${esc(c.businessName)}</h1>
    <p class="tagline">${esc(c.tagline)}</p>
    <div class="hero-cta">
      <a class="btn" href="${contactHref}" data-nav="contact">${esc(t.cta ?? "Get in touch")}</a>
      <a class="btn ghost" href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a>
    </div>
  </div>
</section>`;
}

function heroLite(t: Theme, c: SiteContent, label: string): string {
  return `
<section class="hero lite" data-fm-sec="hero">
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

const servicesHtml = (c: SiteContent) => sec("services", "What we do", "Services", `
  <div class="grid g3">
    ${c.services.map((s) => `
      <div class="card">
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.desc)}</p>
        ${s.price ? `<span class="price">${esc(s.price)}</span>` : ""}
      </div>`).join("")}
  </div>`);

const galleryHtml = (c: SiteContent) => sec("gallery", "The work", "Gallery", `
  <div class="grid g3">
    ${c.gallery.map((g) => `
      <figure class="shot">
        <img src="${g.src}" alt="${esc(g.caption)}" loading="lazy" onerror="this.closest('figure').classList.add('noimg')">
        <figcaption>${esc(g.caption)}</figcaption>
      </figure>`).join("")}
  </div>`);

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

const reviewsHtml = (c: SiteContent) => sec("reviews", "Word of mouth", "Reviews", `
  <div class="grid g3">
    ${c.testimonials.map((r) => `
      <blockquote class="card review">
        <span class="st">${stars(r.stars)}</span>
        <p>${esc(r.text)}</p>
        <footer>— ${esc(r.name)}</footer>
      </blockquote>`).join("")}
  </div>`);

const specialsHtml = (c: SiteContent) => sec("specials", "Specials & offers", "This month", `
  <div class="grid g3">
    ${c.specials.map((s) => `
      <div class="card accent-edge">
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.desc)}</p>
        ${s.price ? `<span class="price">${esc(s.price)}</span>` : ""}
      </div>`).join("")}
  </div>`);

const faqHtml = (c: SiteContent) => sec("faq", "Questions, answered", "FAQ", `
  <div class="faqs">
    ${c.faqs.map((f) => `
      <details class="card faq">
        <summary>${esc(f.q)}</summary>
        <p>${esc(f.a)}</p>
      </details>`).join("")}
  </div>`);

const teamHtml = (c: SiteContent) => sec("team", "The people", "Team", `
  <div class="grid g3">
    ${c.team.map((m) => `
      <div class="card center">
        <div class="avatar">${esc(m.name.slice(0, 1))}</div>
        <h3>${esc(m.name)}</h3>
        <p class="muted">${esc(m.role)}</p>
      </div>`).join("")}
  </div>`);

const newsHtml = (c: SiteContent) => sec("news", "News & notes", "Happening now", `
  <div class="grid g2">
    ${c.news.map((n) => `
      <article class="card">
        <p class="kicker">${esc(n.date)}</p>
        <h3>${esc(n.title)}</h3>
        <p>${esc(n.excerpt)}</p>
      </article>`).join("")}
  </div>`);

const contactHtml = (c: SiteContent) => sec("contact", "Come see us", "Contact", `
  <div class="split">
    <div class="card solid">
      <h3>${esc(c.businessName)}</h3>
      <p>${esc(c.address)}</p>
      <p><a href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a></p>
      <p><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>
      <table class="hours">
        ${c.hours.map((h) => `<tr><td>${esc(h.days)}</td><td>${esc(h.time)}</td></tr>`).join("")}
      </table>
    </div>
    <form class="card solid" onsubmit="var f=this;location.href='mailto:${esc(c.email)}?subject='+encodeURIComponent('Inquiry from '+f.name.value)+'&body='+encodeURIComponent(f.message.value+' — '+f.name.value+', '+f.phone.value);return false;">
      <h3>Send a message</h3>
      <label>Name <input name="name" required placeholder="Your name"></label>
      <label>Phone <input name="phone" placeholder="(555) 555-5555"></label>
      <label>Message <textarea name="message" rows="4" required placeholder="How can we help?"></textarea></label>
      <button class="btn" type="submit">Send it</button>
    </form>
  </div>`);

function sectionFor(id: PageId, _t: Theme, c: SiteContent): string {
  switch (id) {
    case "home": return "";
    case "services": return servicesHtml(c);
    case "about": return aboutHtml(c);
    case "gallery": return galleryHtml(c);
    case "reviews": return reviewsHtml(c);
    case "specials": return specialsHtml(c);
    case "faq": return faqHtml(c);
    case "team": return teamHtml(c);
    case "news": return newsHtml(c);
    case "contact": return contactHtml(c);
  }
}

/* ── assemble ─────────────────────────────────────────────────────── */

export function renderSite(t: Theme, c: SiteContent, opts: RenderOpts): string {
  const plan = planPages(opts.pageCount);
  const single = plan.length === 1;
  const physical = !!opts.onlyPage; // one .html file per page (zip export)

  // Which pages render, and what their nav links point at.
  const fileFor = (id: PageId) => (plan.indexOf(id) === 0 ? "index.html" : `${id}.html`);
  /* 1-page sites are one document no matter how they're exported, so their
   * links are always in-page jumps — pointing them at services.html produced
   * links that went nowhere. */
  const hrefFor = (id: PageId) => (single ? `#sec-${id}` : physical ? fileFor(id) : `#${id}`);
  const contactHref = hrefFor("contact");

  const navIds = (
    single
      ? (["services", "gallery", "about", "contact"] as PageId[])
      : plan.filter((p) => p !== "home")
  ).slice(0, 6);

  const navLinks = navIds.map((p) => `<a href="${hrefFor(p)}" data-nav="${p}">${LABEL[p]}</a>`).join("");

  let bodyPages: string;
  if (physical) {
    const p = opts.onlyPage!;
    bodyPages =
      p === "home"
        ? `${heroHtml(t, c, contactHref)}${introHtml(t, c)}${single ? PAGE_ORDER.filter((x) => x !== "home").map((id) => sectionFor(id, t, c)).join("") : sectionFor("services", t, c) + sectionFor("reviews", t, c)}`
        : `${heroLite(t, c, LABEL[p])}${sectionFor(p, t, c)}`;
  } else if (single) {
    bodyPages =
      heroHtml(t, c, contactHref) +
      introHtml(t, c) +
      PAGE_ORDER.filter((x) => x !== "home").map((id) => sectionFor(id, t, c)).join("");
  } else {
    bodyPages = plan
      .map((p) =>
        p === "home"
          ? `<div data-page="home">${heroHtml(t, c, contactHref)}${introHtml(t, c)}${sectionFor("services", t, c)}${sectionFor("reviews", t, c)}</div>`
          : `<div data-page="${p}" hidden>${heroLite(t, c, LABEL[p])}${sectionFor(p, t, c)}</div>`
      )
      .join("\n");
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.businessName)} — ${esc(c.industry)} in ${esc(town(c))}</title>
<meta name="description" content="${esc(c.tagline)} ${esc(c.businessName)}, ${esc(c.address)}.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${fam(t.fonts.display)}:wght@500;600;700;800&family=${fam(t.fonts.body)}:wght@400;500;600&display=swap" rel="stylesheet">
<style>${css(t)}</style>
</head>
<body>
<header class="top">
  <div class="wrap nav">
    <a class="brand" href="${physical && !single ? "index.html" : single ? "#sec-home" : "#home"}" data-nav="home">${esc(c.businessName)}</a>
    <nav class="links">${navLinks}</nav>
    <a class="btn small" href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a>
  </div>
</header>
<main>
${bodyPages}
</main>
<footer class="foot">
  <div class="wrap foot-in">
    <div>
      <p class="brand-foot">${esc(c.businessName)}</p>
      <p>${esc(c.address)} · <a href="tel:${esc(tel(c.phone))}">${esc(c.phone)}</a></p>
    </div>
    <p class="built">Site built with <strong>Forge Mode</strong></p>
  </div>
</footer>
${!physical ? routerJs() : ""}
${opts.edit ? bridgeJs() : ""}
</body>
</html>`;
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
  function fromHash(){var h=(location.hash||'').replace(/^#/,'').replace(/^sec-/,'');return h||'home';}
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a[data-nav]'):null;
    if(!a)return;
    var href=a.getAttribute('href')||'';
    if(href.charAt(0)!=='#')return;
    e.preventDefault();
    var id=href.replace(/^#/,'').replace(/^sec-/,'');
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
.sec:nth-of-type(even){background:var(--surface)}
.split{display:grid;grid-template-columns:1.4fr 1fr;gap:40px;align-items:start}
@media(max-width:820px){.split{grid-template-columns:1fr}.links{display:none}}
.grid{display:grid;gap:20px}
.g3{grid-template-columns:repeat(3,1fr)}
.g2{grid-template-columns:repeat(2,1fr)}
@media(max-width:900px){.g3{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){.g3,.g2{grid-template-columns:1fr}}
.card{background:var(--surface);border:1px solid color-mix(in srgb,var(--text) 9%,transparent);border-radius:var(--radius);padding:24px}
.sec:nth-of-type(even) .card{background:var(--bg)}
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
[data-fm-sel]{outline:2px solid #ff4d12!important;outline-offset:2px}
[data-fm-hov]{outline:1px dashed color-mix(in srgb,#ff4d12 70%,transparent);outline-offset:2px}
html.fm-edit [data-fm-hov]{cursor:crosshair}
html.fm-edit a,html.fm-edit button,html.fm-edit summary{cursor:crosshair}
`;
}

/** Zip export: one physical HTML file per page. */
export function renderMulti(t: Theme, c: SiteContent, pageCount: number): Record<string, string> {
  const plan = planPages(pageCount);
  const out: Record<string, string> = {};
  for (const p of plan) {
    out[plan.indexOf(p) === 0 ? "index.html" : `${p}.html`] = renderSite(t, c, {
      pageCount,
      onlyPage: p,
    });
  }
  return out;
}

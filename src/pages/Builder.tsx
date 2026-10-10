import {
  ArrowDown, ArrowRight, ArrowUp, CheckCircle, CreditCard, Download, EyeOff, FileArchive, FileCheck, Hammer,
  Loader2, Monitor, PenLine, Plus, Share2, ShieldCheck, Shirt, Smartphone, Sparkles, Store, Trash2, X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import IntelIngest, { type IntelFilledRow } from "../components/IntelIngest";
import FeatureCloset from "../components/FeatureCloset";
import { DEFAULT_FEATURES, FEATURE_CLOSET, featureIncludedIn, featurePrice } from "../data/featureCloset";
import { INTEL_FIELD_LABELS, detectIndustryKey, parseIntel, templateIdFromIntel, type IntelResult } from "../lib/intel";
import { downloadText, downloadZip } from "../lib/exporter";
import { buildManualContent, generateContent, normalizeGeneratedContent } from "../lib/contentEngine";
import { renderMulti, renderSite } from "../lib/renderSite";
import { apiUrl, health, serverUp, validateCode } from "../lib/store";
import { MEMBERSHIP, MANUAL_PAY, priceFor, SITE, STRIPE_PAY_LINK, cashAppUrl } from "../config/site";
import { getTemplate, industryList, templates } from "../data/templates";
import { loadIntake, resolveIntake } from "../lib/intake";
import { blankManualBrief, type Brief, type FeaturePick, type ManualBrief, type OrderRecord, type SiteContent } from "../lib/types";
import { cn } from "../utils/cn";
import { createManifest, embedManifestInHtml, newSiteId, type ProvenanceManifest } from "../lib/provenance";
import { runAudit, type AuditReport } from "../lib/sentinel";

interface Sel {
  tag: string;
  text: string;
}

function newSecureOrderId(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return `FM-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export default function Builder() {
  const [params] = useSearchParams();

  /* ── the five answers, if the visitor gave them ──
   * The landing quiz resolves answers → template + size + headline. The
   * Builder reads that same resolution, so arriving here from /start or
   * from the home-page quiz means the form is already filled and the
   * preview is one click from being live. A URL parameter always wins
   * over a remembered answer — a rep's link is more specific than a
   * visitor's last session. */
  const intake = useMemo(() => loadIntake(), []);
  const intakeResult = useMemo(() => (intake ? resolveIntake(intake) : null), [intake]);
  const fromQuiz = params.has("intake") || (!params.has("template") && !!intakeResult);

  const [templateId, setTemplateId] = useState(
    params.get("template") || intakeResult?.theme.id || templates[0].id,
  );
  const [pages, setPages] = useState(() => {
    const raw = params.get("pages");
    const n = raw ? Number(raw) : (intakeResult?.pages ?? 3);
    return Number.isFinite(n) ? Math.min(10, Math.max(1, Math.round(n))) : 3;
  });
  const theme = getTemplate(templateId);
  const genId = useRef(0);
  const [brief, setBrief] = useState<Brief>({
    businessName: params.get("sample") || intake?.name || "",
    address: "",
    phone: "",
    email: "",
    vibe: fromQuiz ? (intakeResult?.brief.vibe ?? "") : "",
    words: fromQuiz ? (intake?.words ?? "") : "",
    notes: "",
  });

  /* What the brief says this business *is*. Never applied silently — the
     picker shows the match and waits for a click, because guessing wrong is
     how a tyre shop ends up on a barber template with no warning. */
  const industryHint = useMemo(
    () => detectIndustryKey(brief.businessName, brief.vibe, `${brief.words} ${brief.notes}`),
    [brief.businessName, brief.vibe, brief.words, brief.notes]
  );

  /* fill mode: "smart" (brief → engine fills the rest) or
   * "manual" (customer types every word, zero AI involved) */
  const [mode, setMode] = useState<"smart" | "manual">("smart");
  const [manual, setManual] = useState<ManualBrief>(() => ({
    ...blankManualBrief(),
    businessName: params.get("sample") || "",
  }));

  function switchMode(next: "smart" | "manual") {
    if (next === mode) return;
    /* carry the contact basics across so nobody retypes them */
    if (next === "manual") {
      setManual((m) => ({
        ...m,
        businessName: m.businessName || brief.businessName,
        address: m.address || brief.address,
        phone: m.phone || brief.phone,
        email: m.email || brief.email,
      }));
    } else {
      setBrief((b) => ({
        ...b,
        businessName: b.businessName || manual.businessName,
        address: b.address || manual.address,
        phone: b.phone || manual.phone,
        email: b.email || manual.email,
      }));
    }
    setMode(next);
    setContent(null);
    setFactsReviewed(false);
    setHasPreviewEdits(false);
    setEngine("");
    setSel(null);
    setManifest(null);
    setAudit(null);
    /* the ingest chips described the previous mode's boxes */
    setIntelRows({});
    intelBackup.current = {};
  }

  /* ── research ingest — paste the intel, boxes fill themselves ──
   * One window for D and the reps: everything found out about the
   * business goes in, the brief (or the no-AI manual form) comes out
   * filled. The template is auto-picked from the detected industry.
   * A queue packet lands here the same way via ?intel=…             */
  const [intelText, setIntelText] = useState(() => params.get("intel") || "");
  const [intelRows, setIntelRows] = useState<Record<string, IntelFilledRow>>({});
  const intelBackup = useRef<{ brief?: Brief; manual?: ManualBrief; templateId?: string }>({});

  function applyIntel(r: IntelResult): number {
    const rows: Record<string, IntelFilledRow> = {};
    const backup: { brief?: Brief; manual?: ManualBrief; templateId?: string } = {
      templateId,
    };
    const row = (key: string, label: string, value: string) => {
      rows[key] = { key, label, value: value.slice(0, 60) };
    };

    if (mode === "smart") {
      backup.brief = { ...brief };
      const patch: Partial<Brief> = {};
      const put = (key: keyof Brief, val: string) => {
        if (!val) return;
        (patch as Record<string, string>)[key] = val;
        row(key, INTEL_FIELD_LABELS[key] || key, val);
      };
      put("businessName", r.businessName);
      put("address", r.address);
      put("phone", r.phone);
      put("email", r.email);
      put("vibe", r.vibe);
      put("words", r.words);
      put("notes", r.notes);
      if (Object.keys(patch).length) setBrief((prev) => ({ ...prev, ...patch }));
    } else {
      backup.manual = { ...manual };
      const patch: Partial<ManualBrief> = {};
      if (r.businessName) {
        patch.businessName = r.businessName;
        row("businessName", "Name", r.businessName);
      }
      if (r.words) {
        patch.tagline = r.words;
        row("tagline", "Headline", r.words);
      }
      if (r.about) {
        patch.about = r.about;
        row("about", "About", r.about);
      } else if (r.notes) {
        patch.about = r.notes.slice(0, 400);
        row("about", "About", r.notes.slice(0, 400));
      }
      if (r.address) {
        patch.address = r.address;
        row("address", "Address", r.address);
      }
      if (r.phone) {
        patch.phone = r.phone;
        row("phone", "Phone", r.phone);
      }
      if (r.email) {
        patch.email = r.email;
        row("email", "Email", r.email);
      }
      if (r.services.length) {
        patch.services = r.services.map((s) => ({ name: s.name, desc: "", price: s.price }));
        row("services", "Services", `${r.services.length} item${r.services.length === 1 ? "" : "s"}`);
      }
      if (r.hours.length) {
        patch.hours = r.hours.map((h) => ({ ...h }));
        row("hours", "Hours", `${r.hours.length} row${r.hours.length === 1 ? "" : "s"}`);
      }
      if (Object.keys(patch).length) setManual((prev) => ({ ...prev, ...patch }));
    }

    const tid = templateIdFromIntel(r);
    if (tid && tid !== templateId) {
      setTemplateId(tid);
      setContent(null);
      setManifest(null);
      row("template", "Template", getTemplate(tid).name);
    }

    intelBackup.current = backup;
    setIntelRows(rows);
    return Object.keys(rows).length;
  }

  function undoIntel(key: string) {
    const b = intelBackup.current;
    if (key === "template") {
      if (b.templateId) setTemplateId(b.templateId);
    } else if (mode === "smart" && b.brief) {
      setBrief({ ...brief, [key]: ((b.brief as unknown) as Record<string, string>)[key] ?? "" });
    } else if (mode === "manual" && b.manual) {
      setManual({ ...manual, [key]: ((b.manual as unknown) as Record<string, unknown>)[key] });
    }
    setIntelRows((rs) => {
      const next = { ...rs };
      delete next[key];
      return next;
    });
  }

  function resetIntel() {
    const b = intelBackup.current;
    if (mode === "smart" && b.brief) setBrief(b.brief);
    if (mode === "manual" && b.manual) setManual(b.manual);
    if (b.templateId) setTemplateId(b.templateId);
    setIntelRows({});
  }

  /* keep the ref current so the mount effect calls the live closure */
  const applyIntelRef = useRef(applyIntel);
  useEffect(() => {
    applyIntelRef.current = applyIntel;
  });

  /* a queue packet ("Build in Studio") or a shared link can hand us
   * the intel straight via ?intel=… — parse it on the first render */
  useEffect(() => {
    const it = params.get("intel");
    if (it) applyIntelRef.current(parseIntel(it));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Manual fill: typed words drop straight into the template. No AI. */
  function applyManual() {
    const result = buildManualContent(theme, manual);
    const eng = "typed-by-you · no-AI";
    setContent(result);
    setFactsReviewed(false);
    setHasPreviewEdits(false);
    setEngine(eng);
    setSel(null);
    const siteId = newSiteId();
    const briefFromManual: Brief = {
      businessName: manual.businessName,
      address: manual.address,
      phone: manual.phone,
      email: manual.email,
      vibe: "",
      words: manual.tagline,
      notes: manual.about,
    };
    const man = createManifest({ siteId, theme, content: result, brief: briefFromManual, engine: eng });
    setManifest(man);
    try {
      const htmlForAudit = renderSite(theme, result, { pageCount: pages });
      setAudit(runAudit(embedManifestInHtml(htmlForAudit, man), { siteId, manifest: man }));
    } catch {
      setAudit(null);
    }
  }

  const [content, setContent] = useState<SiteContent | null>(null);
  const [factsReviewed, setFactsReviewed] = useState(false);
  const [hasPreviewEdits, setHasPreviewEdits] = useState(false);
  const [engine, setEngine] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [manifest, setManifest] = useState<ProvenanceManifest | null>(null);
  const [audit, setAudit] = useState<AuditReport | null>(null);

  const [editMode, setEditMode] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [sel, setSel] = useState<Sel | null>(null);
  const [editText, setEditText] = useState("");

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [closetOpen, setClosetOpen] = useState(false);
  /* The closet used to live in component state only: pick features, close
   * the drawer, and they evaporated — never reaching the order, the API, or
   * the staff desk. Now they persist across reloads and travel on the
   * order as a priced, named list. */
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem("fm_feature_set");
      if (!raw) return DEFAULT_FEATURES;
      const saved = JSON.parse(raw) as unknown;
      const known = new Set(FEATURE_CLOSET.filter((f) => featurePrice(f).orderable).map((f) => f.id));
      const ids = Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string" && known.has(id)) : [];
      return ids.length ? ids : DEFAULT_FEATURES;
    } catch {
      return DEFAULT_FEATURES;
    }
  });
  useEffect(() => {
    try { window.localStorage.setItem("fm_feature_set", JSON.stringify(selectedFeatures)); } catch { /* private mode */ }
  }, [selectedFeatures]);

  /* freeze the choice into the shape the order and portal speak */
  const featurePicks: FeaturePick[] = useMemo(
    () => selectedFeatures
      .map((id) => FEATURE_CLOSET.find((f) => f.id === id))
      .filter((f): f is (typeof FEATURE_CLOSET)[number] => !!f && featurePrice(f).orderable)
      .map((f) => ({ id: f.id, name: f.name, price: featurePrice(f).price, includedIn: featureIncludedIn(f) })),
    [selectedFeatures]
  );
  const featureAddOns = featurePicks.reduce((n, f) => n + f.price, 0);
  const [growOpen, setGrowOpen] = useState(false);
  const [socialTitle, setSocialTitle] = useState("");
  const [socialDescription, setSocialDescription] = useState("");
  const [socialImage, setSocialImage] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [campaign, setCampaign] = useState("website-launch");
  const [stripeLive, setStripeLive] = useState<boolean | null>(null);
  const [payLinkLive, setPayLinkLive] = useState(false);
  const [apiDown, setApiDown] = useState(false);
  const [membershipAvailable, setMembershipAvailable] = useState(false);
  const [plan, setPlan] = useState<"onetime" | "membership">("onetime");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [portalOrderId, setPortalOrderId] = useState("");
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [codeMsg, setCodeMsg] = useState("");
  const [orderResult, setOrderResult] = useState<string | null>(null);
  /* Downloads unlock only when the server says this order is paid. */
  const [releaseState, setReleaseState] = useState<"locked" | "checking" | "released" | "unpaid">("locked");
  const filesUnlocked = releaseState === "released";

  const frameRef = useRef<HTMLIFrameElement>(null);
  const [quickForge, setQuickForge] = useState(false);

  /* Runs once the quick-start brief has committed, so generate() reads the
     fresh brief/pages from the render it was created in. */
  useEffect(() => {
    if (!quickForge) return;
    setQuickForge(false);
    void generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickForge]);

  useEffect(() => {
    /* a quiz answer set is a brief: generate the site on arrival instead
       of asking the customer to press the same button twice */
    if (params.get("sample") || (fromQuiz && intake?.name)) void generate();

    /* Quick Start lane: /builder?quickstart=1&name=…&phone=… carries the
       answers from the four-tap flow straight into the studio so the
       visitor lands on a generated preview, not a blank form. */
    if (params.get("quickstart") === "1") {
      const qsName = params.get("name") || "";
      const qsPhone = params.get("phone") || "";
      const qsCity = params.get("city") || "";
      const qsTagline = params.get("tagline") || "";
      const qsAbout = params.get("about") || "";
      const qsVibe = params.get("vibe") || "";
      const qsPages = Number(params.get("pages") || "3");
      const patch: Partial<Brief> = {};
      // Apply length-limited, non-empty values only.
      if (qsName.trim().length > 0 && qsName.trim().length <= 120) patch.businessName = qsName.trim();
      if (qsPhone.trim().length > 0 && qsPhone.trim().length <= 30) patch.phone = qsPhone.trim();
      if (qsTagline.trim().length > 0 && qsTagline.trim().length <= 200) patch.words = qsTagline.trim();
      if (qsAbout.trim().length > 0 || qsCity.trim().length > 0) {
        const parts: string[] = [];
        if (qsAbout.trim().length > 0 && qsAbout.trim().length <= 500) parts.push(qsAbout.trim());
        if (qsCity.trim().length > 0 && qsCity.trim().length <= 100) parts.push(`Serving ${qsCity.trim()}.`);
        if (parts.length) patch.notes = parts.join(" ");
      }
      // Whitelist-validate vibe — never pass through an unrecognized value.
      if (qsVibe) {
        const vibeMap: Record<string, string> = {
          sharp: "Sharp, classic, no-nonsense",
          friendly: "Friendly, warm, family-run",
          bold: "Bold, modern, high-energy",
          moody: "Moody, private, appointment-only",
        };
        if (vibeMap[qsVibe]) patch.vibe = vibeMap[qsVibe];
      }
      if (Object.keys(patch).length) setBrief((b) => ({ ...b, ...patch }));
      // Explicit range check — clamp pages to [1, 10].
      if (Number.isFinite(qsPages) && qsPages >= 1 && qsPages <= 10) {
        setPages(Math.round(qsPages));
      } else if (Number.isFinite(qsPages)) {
        setPages(qsPages < 1 ? 1 : 10);
      }
      // Ask for generation through state, not a timer: the effect below runs
      // after the brief and page count above have committed, so generate()
      // sees the quick-start values instead of the first-render closure (C2).
      setQuickForge(true);
    }

    const checkout = params.get("checkout");
    if (checkout) {
      setCheckoutOpen(true);
      setPortalOrderId(checkout);
      setOrderResult(`Stripe returned to this page for order ${checkout}. A return URL is not proof of payment; use the order portal and checkout email to verify the current status. Scope and delivery timing are confirmed separately.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const editModeRef = useRef(false);

  /* Tell the preview iframe whether Forge Mode is armed. The bridge lives in
   * the preview the whole time (so toggling never remounts it and wipes your
   * edits), but it only swallows clicks while editing is ON — with it OFF the
   * preview behaves like a real website: menus, buttons, phone links, forms. */
  function pushEdit(on: boolean) {
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage({ forge: "studio", type: "edit", on }, "*");
    } catch {
      /* srcDoc is same-origin, so this shouldn't fire — never block on it */
    }
  }

  /* listen for the selection bridge */
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data;
      if (!d || d.forge !== "site") return;
      if (d.type === "select") {
        setSel({ tag: d.tag, text: d.text });
        setEditText(d.text);
      }
      /* preview just (re)mounted → hand it the current edit state */
      if (d.type === "ready") pushEdit(editModeRef.current);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  /* check whether Stripe is live whenever checkout opens */
  useEffect(() => {
    if (!checkoutOpen) return;
    setStripeLive(null);
    setPayLinkLive(false);
    setApiDown(false);
    setMembershipAvailable(false);
    // No API host at all (static frontend only)? Fall back to the public
    // Stripe payment link so the customer can still pay tonight.
    void serverUp().then((up) => setApiDown(!up));
    void health().then((h) => {
      setStripeLive(!!h?.stripe);
      setPayLinkLive(!!h?.checkoutFallback && !h?.stripe);
      const available = !!h?.membershipAvailable;
      setMembershipAvailable(available);
      if (!available) {
        setPlan("onetime");
        setDiscount(0);
        setCodeMsg("");
      }
    });
  }, [checkoutOpen]);

  /* The Quick Start hand-off calls this with the brief it just patched.
   * Reading the closure alone would use the first render's blank brief. */
  async function generate(briefOverride?: Brief, pagesOverride?: number) {
    const id = ++genId.current;
    const useBrief = briefOverride ?? brief;
    const usePages = pagesOverride ?? pages;
    setGenerating(true);
    setFactsReviewed(false);
    setHasPreviewEdits(false);
    setSel(null);
    let result: SiteContent | null = null;
    let eng = "forge-offline-engine";
    try {
      try {
        const h = await health();
        if (h?.model) {
          const r = await fetch(apiUrl("/api/generate"), {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ templateId, templateName: theme.name, industry: theme.industry, brief: useBrief }),
            signal: typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
              ? AbortSignal.timeout(40000)
              : undefined,
          });
          if (r.ok) {
            const j = await r.json();
            if (j && j.content && typeof j.content === "object") {
              const offlineContent = generateContent(theme, useBrief);
              const modelContent = normalizeGeneratedContent(j.content, offlineContent);
              result = {
                ...modelContent,
                // The customer's brief is authoritative; a model must not
                // rename the business or invent contact details.
                businessName: useBrief.businessName.trim() || offlineContent.businessName,
                industry: theme.industry,
                address: useBrief.address.trim() || offlineContent.address,
                phone: useBrief.phone.trim() || offlineContent.phone,
                email: useBrief.email.trim() || offlineContent.email,
              };
              eng = j.engine || "local-model";
            }
          }
        }
      } catch {
        /* offline path */
      }
      if (!result) result = generateContent(theme, useBrief);
      await new Promise((r) => setTimeout(r, 600));
      if (id !== genId.current) return;
      setContent(result);
      setEngine(eng);
      // Create provenance manifest
      const siteId = newSiteId();
      const man = createManifest({ siteId, theme, content: result, brief: useBrief, engine: eng, model: eng });
      setManifest(man);
      // Run quick audit
      try {
        const htmlForAudit = renderSite(theme, result, { pageCount: usePages });
        const rep = runAudit(embedManifestInHtml(htmlForAudit, man), { siteId, manifest: man });
        setAudit(rep);
      } catch {
        setAudit(null);
      }
    } catch {
      try {
        result = generateContent(theme, useBrief);
        if (id !== genId.current) return;
        setContent(result);
        setEngine("forge-offline-engine");
        const siteId = newSiteId();
        const man = createManifest({ siteId, theme, content: result, brief: useBrief, engine: "forge-offline-engine" });
        setManifest(man);
      } catch {
        /* keep previous */
      }
    } finally {
      if (id === genId.current) setGenerating(false);
    }
  }

  const doc = () => frameRef.current?.contentDocument ?? null;
  const selEl = () => doc()?.querySelector("[data-fm-sel]") as HTMLElement | null;

  function applyText() {
    const el = selEl();
    if (el) {
      el.innerText = editText;
      setHasPreviewEdits(true);
      setFactsReviewed(false);
    }
  }
  function styleSel(prop: string, value: string) {
    const el = selEl();
    if (el) {
      el.style.setProperty(prop, value);
      setHasPreviewEdits(true);
      setFactsReviewed(false);
    }
  }
  function hideSel() {
    const el = selEl();
    if (el) {
      el.style.display = el.style.display === "none" ? "" : "none";
      setHasPreviewEdits(true);
      setFactsReviewed(false);
    }
  }
  function removeSel() {
    const el = selEl();
    if (el) {
      el.remove();
      setSel(null);
      setHasPreviewEdits(true);
      setFactsReviewed(false);
    }
  }
  function moveSection(dir: -1 | 1) {
    const el = selEl();
    const secEl = el?.closest("[data-fm-sec]");
    if (!secEl || !secEl.parentElement) return;
    const parent = secEl.parentElement;
    if (dir === -1 && secEl.previousElementSibling) {
      parent.insertBefore(secEl, secEl.previousElementSibling);
      setHasPreviewEdits(true);
      setFactsReviewed(false);
    }
    if (dir === 1 && secEl.nextElementSibling) {
      parent.insertBefore(secEl.nextElementSibling, secEl);
      setHasPreviewEdits(true);
      setFactsReviewed(false);
    }
  }

  /* Ask the order desk whether this order is paid. Uses the same order-ID +
   * contact check as the customer portal, so a guessed ID alone gets nothing. */
  async function checkPaymentStatus() {
    const email = customerEmail.trim().toLowerCase();
    if (!portalOrderId || !email) {
      setReleaseState("unpaid");
      return;
    }
    setReleaseState("checking");
    try {
      const r = await fetch(apiUrl(`/api/orders/lookup?id=${encodeURIComponent(portalOrderId)}&email=${encodeURIComponent(email)}`));
      if (!r.ok) {
        setReleaseState("unpaid");
        return;
      }
      const j = await r.json();
      setReleaseState(j.status === "paid" ? "released" : "unpaid");
    } catch {
      setReleaseState("unpaid");
    }
  }

  function exportHtml() {
    if (!factsReviewed || !filesUnlocked) return;
    const d = doc();
    if (!d) return;
    const clone = d.documentElement.cloneNode(true) as HTMLElement;
    clone.querySelectorAll("[data-fm-draft-note]").forEach((el) => el.remove());
    clone.classList.remove("fm-edit");
    clone.querySelectorAll("script[data-forge-bridge]").forEach((s) => s.remove());
    clone.querySelectorAll("[data-fm-sel],[data-fm-hov]").forEach((s) => {
      s.removeAttribute("data-fm-sel");
      s.removeAttribute("data-fm-hov");
    });
    let html = `<!doctype html>\n${clone.outerHTML}`;
    if (manifest) {
      html = embedManifestInHtml(html, manifest);
    }
    downloadText(`${(content?.businessName || "site").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`, html);
  }
  function exportZip() {
    if (!content || !factsReviewed || hasPreviewEdits || !filesUnlocked) return;
    let files = renderMulti(theme, content, pages, {
      title: socialTitle, description: socialDescription, image: socialImage, canonicalUrl, campaign,
    }, factsReviewed);
    if (manifest) {
      // Embed manifest in each file + add manifest.json
      const withManifest: Record<string, string> = {};
      for (const [name, html] of Object.entries(files)) {
        withManifest[name] = embedManifestInHtml(html, manifest);
      }
      withManifest["forge-proof-manifest.json"] = JSON.stringify(manifest, null, 2);
      files = withManifest;
    }
    downloadZip(content.businessName || "site", files);
  }

  async function applyCode() {
    if (plan === "membership") {
      setDiscount(0);
      setCodeMsg("Discount codes apply to one-time builds, not memberships.");
      return;
    }
    const hit = await validateCode(code);
    if (hit && hit.value) {
      setDiscount(hit.value);
      setCodeMsg(`Code applied — ${hit.value}% off.`);
    } else {
      setDiscount(0);
      setCodeMsg("That code didn't ring. Try again or skip it.");
    }
  }

  function choosePlan(next: "onetime" | "membership") {
    if (next === "membership" && !membershipAvailable) {
      setPlan("onetime");
      setOrderResult("Membership checkout is paused. Choose a one-time build; recurring fulfillment, renewals, and cancellation handling are not ready yet.");
      return;
    }
    setPlan(next);
    if (next === "membership") {
      setDiscount(0);
      setCodeMsg(discount > 0 ? "Discount codes apply to one-time builds, not memberships." : "");
    } else {
      setCodeMsg("");
    }
  }

  const gross = plan === "membership" ? MEMBERSHIP.price : priceFor(pages);
  /* add-ons ride on top of either plan — the build price never silently
   * absorbs them, and the order keeps the two apart so the staff desk can
   * see "site $249 + features $300" at a glance. */
  const grossTotal = gross + featureAddOns;
  const amount = Math.round(plan === "membership" ? grossTotal : grossTotal * (1 - discount / 100));

  async function placeOrder() {
    setPortalOrderId("");
    if (!customerName.trim()) {
      setOrderResult("We need a name to put the order under — one more box, then we're in.");
      return;
    }
    const normalizedCustomerEmail = customerEmail.trim().toLowerCase();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(normalizedCustomerEmail)) {
      setOrderResult("Add a valid email address for your receipt and private order lookup.");
      return;
    }
    let orderId: string;
    try { orderId = newSecureOrderId(); }
    catch {
      setOrderResult("Secure checkout needs a modern browser with secure random-number support. Update your browser and try again.");
      return;
    }
    const order: OrderRecord = {
      id: orderId,
      kind: "customer",
      templateId,
      templateName: theme.name,
      pages,
      plan,
      amount,
      buildAmount: gross,
      features: featurePicks,
      nextStep: "We’ll review your brief and contact you to confirm scope, delivery timing, and next steps. A delivery date is not set until we agree on it together.",
      discountCode: discount ? code : undefined,
      form: mode === "manual"
        ? {
            customerName: customerName.trim(),
            customerEmail: normalizedCustomerEmail,
            businessName: manual.businessName,
            address: manual.address,
            phone: manual.phone,
            email: manual.email,
            words: manual.tagline,
            notes: manual.about,
            manual,
          }
        : { customerName: customerName.trim(), customerEmail: normalizedCustomerEmail, ...brief },
      status: "pending",
      createdAt: new Date().toISOString(),
      manifestId: manifest?.siteId,
      chainRoot: manifest?.chainRoot,
    };
    try {
      const r = await fetch(apiUrl("/api/checkout"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...order,
          orderId: order.id,
          description: `${theme.name} template — ${pages} page${pages > 1 ? "s" : ""} build`,
        }),
        signal: typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(8000)
          : undefined,
      });
      const j = await r.json();
      if (!r.ok) {
        setOrderResult(`We couldn't place this order (${String(j.error || "checkout-rejected")}). Please review the build and try again, or call ${SITE.phone}.`);
        return;
      }
      setPortalOrderId(order.id);
      if (j.url) {
        location.href = j.url;
        return;
      }
      setOrderResult(
        `Order ${order.id} was received for $${amount}, but online checkout could not be started (${String(j.reason || "payment-unavailable")}). No online payment was confirmed. Call ${SITE.phone} and we’ll confirm the next step, or track the request at /portal.`
      );
    } catch {
      setPortalOrderId("");
      setOrderResult(
        `We couldn’t confirm that your order reached the order desk, so no checkout link was created. Please call ${SITE.phone} before retrying if you’re unsure, to avoid a duplicate request.`
      );
    }
  }

  const srcDoc = useMemo(() => {
    if (!content) return "";
    try {
      const raw = renderSite(theme, content, {
        pageCount: pages,
        edit: true,
        social: { title: socialTitle, description: socialDescription, image: socialImage, canonicalUrl, campaign },
      });
      if (manifest) return embedManifestInHtml(raw, manifest);
      return raw;
    } catch {
      return "";
    }
  }, [content, theme, pages, manifest, socialTitle, socialDescription, socialImage, canonicalUrl, campaign]);

  /* keep the preview in sync with the Forge Mode switch */
  useEffect(() => {
    editModeRef.current = editMode;
    pushEdit(editMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editMode, srcDoc]);

  return (
    <div className="min-h-screen bg-paper-2/50 pb-20 pt-24 md:pt-28">
      <div className="mx-auto max-w-[1500px] px-4 md:px-6">
        {/* top bar */}
        <div className="mb-5 flex flex-wrap items-center gap-4">
          <div>
            {fromQuiz && intake && (
              <p className="mb-2 flex flex-wrap items-center gap-2 rounded-full border border-ember/40 bg-ember/10 px-3 py-1.5 text-[11px] text-ink">
                <Sparkles size={12} className="text-ember" />
                Filled from your five answers — {intake.name || "sample business"}, {intake.pages} page{intake.pages > 1 ? "s" : ""}, {intake.goal} goal.
                <Link to="/start" className="font-display font-bold text-ember underline">
                  Change an answer
                </Link>
              </p>
            )}
            <p className="mlabel ember flex items-center gap-2"><FileCheck size={12} /> The build studio — now with an integrity ledger</p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">
              Template → your words → <span className="text-ember">site preview + manifest</span>
            </h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <select className="fm-input !w-auto" value={templateId} onChange={(e) => { setTemplateId(e.target.value); setContent(null); setFactsReviewed(false); setHasPreviewEdits(false); setManifest(null); }}>
              {industryList().map((ind) => (
                <optgroup key={ind} label={ind}>
                  {templates.filter((t) => t.industry === ind).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}{t.isNew ? " ✦ new" : ""} — {t.industry}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted">Pages</span>
              <input type="range" min={1} max={10} value={pages} onChange={(e) => setPages(Number(e.target.value))} className="w-24" />
              <span className="font-display text-sm font-bold text-ember">{pages}</span>
            </div>
            <span className="font-display text-lg font-extrabold">${priceFor(pages)}</span>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
          {/* left: brief */}
          <div className="space-y-5">
            {/* ── Step 1: what kind of business is this? ──────────────
                Wix asks this before anything else and uses the answer to
                drive every screen after it. The studio used to skip
                straight to a form and quietly hand a tyre shop a barbershop
                template, so this is now a real, visible first step. */}
            <IndustryPicker
              value={templateId}
              hint={industryHint}
              onPick={(id) => { setTemplateId(id); setContent(null); setManifest(null); setAudit(null); }}
            />

            {/* research ingest — paste the intel, boxes fill themselves */}
            <IntelIngest
              text={intelText}
              setText={setIntelText}
              onApply={applyIntel}
              filledRows={Object.values(intelRows)}
              onUndo={undoIntel}
              onReset={resetIntel}
            />

            {/* fill-mode toggle */}
            <div className="grid grid-cols-2 gap-2 rounded-[16px] border border-line bg-white p-2">
              <button
                type="button"
                onClick={() => switchMode("smart")}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 font-display text-xs font-bold transition-all",
                  mode === "smart" ? "bg-ink text-white" : "text-muted hover:text-ink"
                )}
              >
                <Sparkles size={14} /> Smart fill
              </button>
              <button
                type="button"
                onClick={() => switchMode("manual")}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 font-display text-xs font-bold transition-all",
                  mode === "manual" ? "bg-go text-white" : "text-muted hover:text-ink"
                )}
              >
                <PenLine size={14} /> Type it yourself
              </button>
            </div>
            <p className="-mt-3 text-center text-[11px] text-muted">
              {mode === "smart"
                ? "Describe it in a few lines — the engine fills the whole site."
                : "No AI at all. Every word you type drops straight into the template."}
            </p>

            {mode === "smart" ? (
            <form
              className="fm-card space-y-4 p-6"
              onSubmit={(e) => {
                e.preventDefault();
                void generate();
              }}
            >
              <p className="mlabel">The brief — 60 seconds</p>
              {(
                [
                  ["businessName", "Business name", "Your business name"],
                  ["address", "Address", "Street, City, State ZIP"],
                  ["phone", "Phone", "(xxx) xxx-xxxx"],
                  ["email", "Email (optional)", "you@example.com"],
                  ["vibe", "The feel you want", "Warm, sharp, modern, family-run…"],
                ] as const
              ).map(([key, label, ph]) => (
                <label key={key} className="block">
                  <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">{label}</span>
                  <input className="fm-input" placeholder={ph} value={brief[key]} onChange={(e) => setBrief({ ...brief, [key]: e.target.value })} />
                </label>
              ))}
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Your slogan or one-line promise</span>
                <textarea className="fm-input" rows={2} placeholder={"“Done right, every time.”"} value={brief.words} onChange={(e) => setBrief({ ...brief, words: e.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">What should customers know?</span>
                <textarea className="fm-input" rows={2} placeholder="Years in business, what you're known for, specialties." value={brief.notes} onChange={(e) => setBrief({ ...brief, notes: e.target.value })} />
              </label>
              <button type="submit" disabled={generating} className={cn("btn-ember w-full justify-center", generating && "opacity-70")}>
                {generating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {content ? "Re-forge with these words" : "Forge my site + proof"}
              </button>
              {engine && content && (
                <p className="text-center font-mono text-[10px] uppercase tracking-widest text-go">
                  populated by {engine} {manifest ? `• manifest ${manifest.chainRoot.slice(0,8)}` : ""}
                </p>
              )}
            </form>
            ) : (
            <ManualForm
              manual={manual}
              setManual={setManual}
              onApply={applyManual}
              hasPreview={!!content}
            />
            )}

            {/* provenance + audit panel */}
            {manifest && audit && (
              <div className="fm-card border-ember/30 bg-ember/5 p-6">
                <p className="mlabel ember flex items-center gap-2"><ShieldCheck size={13} /> Integrity ledger + Sentinel</p>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white p-3"><p className="font-display text-xl font-bold text-ember">{audit.score}</p><p className="font-mono text-[10px] uppercase">Score</p></div>
                  <div className="rounded-xl bg-white p-3"><p className="font-display text-xl font-bold">{manifest.sections.length}</p><p className="font-mono text-[10px] uppercase">Sections chained</p></div>
                  <div className="rounded-xl bg-white p-3"><p className="font-display text-xl font-bold text-go">{audit.manifestValid ? "VALID" : "—"}</p><p className="font-mono text-[10px] uppercase">Ledger</p></div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">{audit.summary}</p>
                <p className="mt-2 text-[10px] leading-relaxed text-muted">A valid ledger means the section checksums match this manifest; it does not authenticate an author or verify that site copy is true.</p>
                <div className="mt-3 flex gap-2">
                  <Link to="/sentinel" className="btn-ghost w-full justify-center !py-2 !text-xs"><ShieldCheck size={12} /> Open Sentinel</Link>
                  <button onClick={()=>downloadText(`${manifest.siteId}-manifest.json`, JSON.stringify(manifest, null, 2))} className="btn-ghost w-full justify-center !py-2 !text-xs"><Download size={12} /> Manifest</button>
                </div>
              </div>
            )}

            {/* forge panel */}
            {editMode && content && (
              <div className="fm-card border-ember/40 p-6">
                <p className="mlabel ember flex items-center gap-2"><Hammer size={13} /> Forge Mode — click anything in the preview</p>
                {sel ? (
                  <div className="mt-4 space-y-3">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted">selected: &lt;{sel.tag.toLowerCase()}&gt;</p>
                    <textarea className="fm-input" rows={3} value={editText} onChange={(e) => setEditText(e.target.value)} />
                    <button onClick={applyText} className="btn-ember w-full justify-center !py-2 !text-xs">Apply text</button>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] uppercase text-muted">Accent</span>
                        <input type="color" className="h-9 w-full cursor-pointer rounded border border-line" onChange={(e) => styleSel("color", e.target.value)} />
                      </label>
                      <label className="block">
                        <span className="mb-1 block font-mono text-[10px] uppercase text-muted">Background</span>
                        <input type="color" className="h-9 w-full cursor-pointer rounded border border-line" onChange={(e) => styleSel("background", e.target.value)} />
                      </label>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <button onClick={() => moveSection(-1)} title="Section up" className="grid h-9 place-items-center rounded-lg border border-line hover:border-ember hover:text-ember"><ArrowUp size={14} /></button>
                      <button onClick={() => moveSection(1)} title="Section down" className="grid h-9 place-items-center rounded-lg border border-line hover:border-ember hover:text-ember"><ArrowDown size={14} /></button>
                      <button onClick={hideSel} title="Hide / show" className="grid h-9 place-items-center rounded-lg border border-line hover:border-ember hover:text-ember"><EyeOff size={14} /></button>
                      <button onClick={removeSel} title="Delete" className="grid h-9 place-items-center rounded-lg border border-line hover:text-red-600 hover:border-red-400"><Trash2 size={14} /></button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-muted">Section arrows move the whole section the clicked element lives in. Extract bakes your edits in + updates the manifest checksums.</p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted">Click any headline, price, photo caption or section in the preview to edit it here.</p>
                )}
              </div>
            )}

            {/* extract + order */}
            {content && (
              <div role="note" className="rounded-xl border border-amber-500/50 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                <strong>Draft content needs review.</strong> Templates and AI-generated copy may contain invented prices, hours, reviews, credentials, or service claims. The preview is permanently labeled as a draft. Before exporting, ordering, or sharing, verify or remove each business-specific claim and confirm you are authorized to use the material. Checksums do not prove authorship or factual accuracy.
                <label className="mt-3 flex items-start gap-2 font-semibold">
                  <input
                    type="checkbox"
                    className="mt-0.5 accent-amber-700"
                    checked={factsReviewed}
                    onChange={(e) => setFactsReviewed(e.target.checked)}
                  />
                  <span>I reviewed the current page and metadata, confirmed or removed its factual claims, and am authorized to export, order, or share this content.</span>
                </label>
              </div>
            )}
            {content && (
              <div className="fm-card space-y-3 p-6">
                <p className="mlabel">Take it with you — now with proof</p>
                {!filesUnlocked && (
                  <div className="rounded-lg border border-ember/30 bg-ember/5 p-3 text-xs leading-relaxed text-ink">
                    <p className="font-semibold">Your files unlock when payment is confirmed.</p>
                    {portalOrderId ? (
                      <>
                        <p className="mt-1 text-muted">
                          Put order <strong className="font-mono">{portalOrderId}</strong> in your payment note, then check status.
                        </p>
                        <button
                          type="button"
                          onClick={() => void checkPaymentStatus()}
                          disabled={releaseState === "checking"}
                          className="btn-ghost mt-2 w-full justify-center !py-2 !text-xs disabled:opacity-50"
                        >
                          {releaseState === "checking" ? "Checking…" : "Check payment status"}
                        </button>
                        {releaseState === "unpaid" && (
                          <p className="mt-2 text-muted">Not confirmed yet. Payment can take a few minutes to show up on our side.</p>
                        )}
                      </>
                    ) : (
                      <p className="mt-1 text-muted">Place your order below first. Your order ID appears there.</p>
                    )}
                  </div>
                )}
                <button onClick={exportHtml} disabled={!factsReviewed || !filesUnlocked} className="btn-ghost w-full justify-center !py-2.5 !text-xs disabled:cursor-not-allowed disabled:opacity-50">
                  <Download size={14} /> Download page + build manifest
                </button>
                <button onClick={exportZip} disabled={!factsReviewed || hasPreviewEdits || !filesUnlocked} className="btn-ghost w-full justify-center !py-2.5 !text-xs disabled:cursor-not-allowed disabled:opacity-50">
                  <FileArchive size={14} /> Download full site .zip + manifest.json ({pages} page{pages > 1 ? "s" : ""})
                </button>
                <button onClick={() => setCheckoutOpen(true)} disabled={!factsReviewed} className="btn-ember w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
                  <CreditCard size={15} /> Order this build — ${grossTotal}
                </button>
                {!factsReviewed && <p className="text-center text-[11px] text-muted">Complete the fact-review acknowledgement to enable export, sharing, and checkout.</p>}
                {hasPreviewEdits && <p className="text-center text-[11px] text-ember">The full-site ZIP uses saved content and does not include click-to-edit changes. The edited single-page export remains available after review.</p>}
                <p className="text-center text-[11px] text-muted">
                  {priceFor(pages)} build{featureAddOns > 0 ? ` + ${featureAddOns} in features you've equipped` : ""} · integrity ledger + Sentinel free scan included
                </p>
              </div>
            )}
          </div>

          {/* right: preview */}
          <div className="overflow-hidden rounded-[18px] border border-line bg-white shadow-xl">
            <div className="browser-bar flex flex-wrap items-center gap-2 px-4 py-2.5 text-white">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-2 hidden rounded-md bg-ink-3 px-3 py-1 font-mono text-[10px] text-white/60 sm:block">
                {(brief.businessName || theme.name).toLowerCase().replace(/[^a-z0-9]+/g, "")}.com {manifest ? `• manifest:${manifest.chainRoot.slice(0,8)}` : ""} {audit ? `• sentinel:${audit.score}` : ""}
              </span>
              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={() => setClosetOpen(true)}
                  className="flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 font-display text-xs font-bold text-white/80 hover:bg-white/20 hover:text-white"
                  title="Open the Feature Closet"
                >
                  <Shirt size={13} /> Features <span className="rounded-full bg-ember px-1.5 py-0.5 text-[9px] text-white">{selectedFeatures.length}</span>
                </button>
                {content && (
                  <button
                    onClick={() => setGrowOpen(true)}
                    disabled={!factsReviewed}
                    className="flex items-center gap-1.5 rounded-full bg-go px-3.5 py-1.5 font-display text-xs font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    title={factsReviewed ? "Create the social preview and campaign share kit" : "Complete the fact and permission review before sharing"}
                  >
                    <Share2 size={13} /> Grow
                  </button>
                )}
                <button
                  onClick={() => setDevice(device === "desktop" ? "mobile" : "desktop")}
                  className="grid h-8 w-8 place-items-center rounded-lg text-white/70 hover:bg-ink-3 hover:text-white"
                  title="Toggle device"
                >
                  {device === "desktop" ? <Smartphone size={14} /> : <Monitor size={14} />}
                </button>
                <button
                  onClick={() => { setEditMode((v) => !v); setSel(null); }}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-bold transition-all",
                    editMode ? "bg-ember text-white" : "bg-ink-3 text-white/70 hover:text-white"
                  )}
                >
                  {editMode ? <EyeOff size={13} /> : <Hammer size={13} />}
                  Forge Mode {editMode ? "ON" : "OFF"}
                </button>
              </div>
            </div>
            <div className={cn("mx-auto bg-paper transition-all duration-300", device === "mobile" ? "max-w-[400px] border-x border-line" : "max-w-full")} style={{ height: "calc(100vh - 190px)", minHeight: 520 }}>
              {content && srcDoc ? (
                <iframe
                  ref={frameRef}
                  title="Draft site preview"
                  srcDoc={srcDoc}
                  onLoad={() => pushEdit(editModeRef.current)}
                  className="h-full w-full border-0"
                />
              ) : content ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
                  <p className="font-display text-lg font-bold">Preview didn't render.</p>
                  <p className="max-w-sm text-sm text-muted">Hit “Forge my site” again — the offline engine will fill it.</p>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 p-10 text-center">
                  <img src={theme.image} alt="" className="h-40 w-64 rounded-xl object-cover opacity-90" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
                  <p className="font-display text-lg font-bold">{theme.name} · {theme.industry}</p>
                  <p className="max-w-sm text-sm text-muted">{theme.blurb}</p>
                  <p className="mlabel">
                    {mode === "smart" ? "Fill the brief, then hit “Forge my site”" : "Type your words, then hit “Put my words in” — no AI"}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <FeatureCloset open={closetOpen} onClose={() => setClosetOpen(false)} selected={selectedFeatures} onSelected={setSelectedFeatures} />

      {/* Growth Share System — metadata, campaign link and public share drawer */}
      {growOpen && content && (
        <div className="modal fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/70 p-4 backdrop-blur-sm" onClick={() => setGrowOpen(false)}>
          <div className="fm-card my-8 w-full max-w-2xl p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div><p className="mlabel ember flex items-center gap-2"><Share2 size={12} /> Growth Share System</p><h3 className="font-display mt-2 text-2xl font-extrabold">Turn this page into a campaign</h3><p className="mt-1 text-sm text-muted">Preview → share → tagged visit. A share initiation is never reported as a visit.</p></div>
              <button onClick={() => setGrowOpen(false)} aria-label="Close Growth Share System" className="text-muted hover:text-ink"><X size={20} /></button>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Social title"><input className="fm-input" value={socialTitle} onChange={(e) => { setFactsReviewed(false); setSocialTitle(e.target.value); }} placeholder={`${content.businessName} — ${content.tagline}`} /></Field>
              <Field label="Campaign name"><input className="fm-input" value={campaign} onChange={(e) => { setFactsReviewed(false); setCampaign(e.target.value.replace(/\s+/g, "-").toLowerCase()); }} placeholder="website-launch" /></Field>
              <div className="sm:col-span-2"><Field label="Social description"><textarea className="fm-input" rows={2} value={socialDescription} onChange={(e) => { setFactsReviewed(false); setSocialDescription(e.target.value); }} placeholder={`${content.tagline} ${content.address}`} /></Field></div>
              <Field label="Canonical live URL"><input type="url" className="fm-input" value={canonicalUrl} onChange={(e) => { setFactsReviewed(false); setCanonicalUrl(e.target.value); }} placeholder="https://yourbusiness.com/" /></Field>
              <Field label="Social image URL"><input type="url" className="fm-input" value={socialImage} onChange={(e) => { setFactsReviewed(false); setSocialImage(e.target.value); }} placeholder={theme.image} /></Field>
            </div>
            <div className="mt-5 rounded-xl border border-line bg-paper-2 p-4">
              <p className="font-display text-sm font-bold">Social preview health</p>
              <ul className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                <li className={socialTitle.trim() || content.businessName ? "text-go" : "text-ember"}>✓ Page-specific title</li>
                <li className={socialDescription.trim() || content.tagline ? "text-go" : "text-ember"}>✓ Description</li>
                <li className={socialImage.trim() || theme.image ? "text-go" : "text-ember"}>✓ Share image</li>
                <li className={/^https:\/\//i.test(canonicalUrl) ? "text-go" : "text-ember"}>{/^https:\/\//i.test(canonicalUrl) ? "✓" : "○"} Published canonical URL</li>
              </ul>
              {!canonicalUrl && <p className="mt-2 text-[11px] text-muted">Add the final HTTPS address before publishing so social networks identify and preview the right page.</p>}
            </div>
            {!factsReviewed && <p className="mt-3 text-xs text-ember">Close this panel and repeat the fact/permission acknowledgement before applying share metadata.</p>}
            <div className="mt-5 flex flex-wrap justify-end gap-3"><button className="btn-ghost" onClick={() => setGrowOpen(false)}>Keep editing</button><button className="btn-ember disabled:cursor-not-allowed disabled:opacity-50" disabled={!factsReviewed} onClick={() => setGrowOpen(false)}><Share2 size={15} /> Apply share kit</button></div>
          </div>
        </div>
      )}

      {/* checkout modal */}
      {checkoutOpen && (
        <div className="modal fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4 backdrop-blur-sm" onClick={() => setCheckoutOpen(false)}>
          <div className="fm-card w-full max-w-lg p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="mlabel ember flex items-center gap-2"><FileCheck size={12} /> Checkout + Proof</p>
                  {stripeLive === true && (
                    <span className="rounded-full bg-go/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-go">
                      Live Stripe checkout
                    </span>
                  )}
                  {stripeLive === false && payLinkLive && (
                    <span className="rounded-full bg-go/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-go">
                      Secure Stripe payment link
                    </span>
                  )}
                  {stripeLive === false && !payLinkLive && !(apiDown && (STRIPE_PAY_LINK || MANUAL_PAY.cashapp || MANUAL_PAY.zelle || MANUAL_PAY.paypal)) && (
                    <span className="rounded-full bg-ember/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ember">
                      Online payment unavailable
                    </span>
                  )}
                  {apiDown && (STRIPE_PAY_LINK || MANUAL_PAY.cashapp || MANUAL_PAY.zelle || MANUAL_PAY.paypal) && (
                    <span className="rounded-full bg-go/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-go">
                      {STRIPE_PAY_LINK ? "Secure Stripe payment" : "Pay from your phone"}
                    </span>
                  )}
                </div>
                <h3 className="font-display mt-2 text-2xl font-extrabold">{content?.businessName || theme.name}</h3>
                <p className="mt-1 text-sm text-muted">
                  {theme.industry} · {pages} page{pages > 1 ? "s" : ""}
                  {mode === "manual" ? " · typed by you (no AI)" : ""}
                  {manifest ? ` · ${manifest.siteId}` : ""}
                </p>
              </div>
              <button onClick={() => setCheckoutOpen(false)} className="text-muted hover:text-ink"><X size={20} /></button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {(
                [
                  ["onetime", `One-time build`, `$${priceFor(pages)}`, "Exportable site files + build manifest"],
                  ["membership", `Membership${membershipAvailable ? "" : " — paused"}`, membershipAvailable ? `$${MEMBERSHIP.price}/mo` : "Not available", "Supported Builder edits + scoped help"],
                ] as const
              ).map(([id, label, price, sub]) => (
                <button
                  key={id}
                  onClick={() => choosePlan(id)}
                  disabled={id === "membership" && !membershipAvailable}
                  aria-disabled={id === "membership" && !membershipAvailable}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-all",
                    plan === id ? "border-ember bg-ember/5 ring-2 ring-ember/30" : "border-line hover:border-ember/50",
                    id === "membership" && !membershipAvailable && "cursor-not-allowed opacity-60 hover:border-line"
                  )}
                >
                  <p className="font-display text-sm font-bold">{label}</p>
                  <p className="font-display mt-1 text-xl font-extrabold text-ember">{price}</p>
                  <p className="mt-1 text-[11px] text-muted">{id === "membership" && !membershipAvailable ? "Recurring billing and service are paused until fulfillment, renewals, and cancellation are ready." : sub}</p>
                </button>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <input className="fm-input" placeholder="Discount code" value={code} onChange={(e) => setCode(e.target.value)} disabled={plan === "membership"} />
              <button onClick={applyCode} disabled={plan === "membership"} className="btn-ghost shrink-0 !py-2 !text-xs disabled:cursor-not-allowed disabled:opacity-50">Apply</button>
            </div>
            {codeMsg && <p className="mt-2 text-xs text-muted">{codeMsg}</p>}

            {/* features are chosen BEFORE the card is charged, and the
                running total above updates the moment they are */}
            <button
              onClick={() => setClosetOpen(true)}
              className="mt-3 flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-left transition hover:border-ember"
            >
              <span className="flex items-center gap-2.5">
                <Shirt size={15} className="text-ember" />
                <span>
                  <span className="block font-display text-sm font-bold">Features — {selectedFeatures.length} equipped</span>
                  <span className="block text-[11px] text-muted">
                    {featureAddOns > 0 ? `${featureAddOns} dollar${featureAddOns === 1 ? "" : "s"} of add-ons` : "everything included so far"}
                  </span>
                </span>
              </span>
              <span className="font-display text-sm font-bold text-ember">Edit</span>
            </button>

            <label className="mt-4 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Your name (for the order)</span>
              <input className="fm-input" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your first name" autoComplete="name" />
            </label>
            <label className="mt-3 block">
              <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">Your email (receipt + private order lookup)</span>
              <input type="email" className="fm-input" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
            </label>

            <div className="mt-6 rounded-xl bg-paper-2 px-5 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">{plan === "membership" ? "Membership" : `${pages}-page build`}</span>
                <span className="font-display font-bold">${gross}</span>
              </div>
              {featureAddOns > 0 && (
                <div className="mt-2 flex items-start justify-between gap-3 text-sm">
                  <span className="text-muted">
                    Features ({featurePicks.filter((f) => f.price > 0).length} add-on{featurePicks.filter((f) => f.price > 0).length === 1 ? "" : "s"})
                    <span className="mt-0.5 block text-[10px] leading-snug text-muted/80">
                      {featurePicks.filter((f) => f.price > 0).map((f) => f.name).join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 font-display font-bold">${featureAddOns}</span>
                </div>
              )}
              {featurePicks.some((f) => f.price === 0) && (
                <p className="mt-2 text-[10px] leading-snug text-go">
                  <CheckCircle size={10} className="mr-1 inline" />
                  {featurePicks.filter((f) => f.price === 0).length} included with every build:{" "}
                  {featurePicks.filter((f) => f.price === 0).map((f) => f.name).join(", ")}
                </p>
              )}
              {discount > 0 && (
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted">Discount ({code})</span>
                  <span className="font-display font-bold text-go">−{grossTotal - amount}</span>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                <span className="font-display text-sm font-bold">Total {plan === "membership" ? "today" : "due"}</span>
                <span className="font-display text-2xl font-extrabold text-ember">
                  ${amount}
                </span>
              </div>
              {plan === "membership" && <p className="mt-2 text-right text-[10px] leading-relaxed text-muted">Then ${MEMBERSHIP.price}/mo recurring; selected feature add-ons are charged once. Contact {SITE.email} to request cancellation. Sentinel monitoring is not included.</p>}
            </div>

            {apiDown && (STRIPE_PAY_LINK || MANUAL_PAY.cashapp || MANUAL_PAY.zelle || MANUAL_PAY.paypal) ? (
              <div className="mt-5 rounded-xl border border-go/40 bg-go/5 p-5">
                <p className="font-display text-sm font-bold">Pay ${amount} now — no account, no waiting</p>
                {STRIPE_PAY_LINK ? (
                  <>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Secure Stripe payment. Type <strong>${amount}</strong> on the Stripe page and use your
                      real email{customerEmail.trim() ? ` (${customerEmail.trim()})` : ""} so we can match your
                      payment instantly. We call or text to confirm scope and timing right after.
                    </p>
                    <a href={STRIPE_PAY_LINK} target="_blank" rel="noreferrer" className="btn-ember mt-4 w-full justify-center !py-3.5">
                      <CreditCard size={16} /> Pay ${amount} securely
                    </a>
                  </>
                ) : (
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Send <strong>${amount}</strong> with your name in the note, then text the screenshot
                    to {SITE.phone} — we confirm scope and timing right after.
                  </p>
                )}
                {portalOrderId && (
                  <p className="mt-3 rounded-lg border border-line bg-paper-2 p-3 text-xs leading-relaxed text-ink">
                    Put your order ID <strong className="font-mono">{portalOrderId}</strong> in the payment note so we can match your money to your order.
                  </p>
                )}
                {(MANUAL_PAY.cashapp || MANUAL_PAY.zelle || MANUAL_PAY.paypal) && (
                  <div className="mt-3 space-y-2 border-t border-go/30 pt-3">
                    {MANUAL_PAY.cashapp && (
                      <a href={cashAppUrl(MANUAL_PAY.cashapp)} target="_blank" rel="noreferrer" className="btn-ghost w-full justify-center !py-2.5 !text-xs">
                        <CreditCard size={14} /> Cash App {MANUAL_PAY.cashapp} — send ${amount}
                      </a>
                    )}
                    {MANUAL_PAY.paypal && (
                      <a href={MANUAL_PAY.paypal} target="_blank" rel="noreferrer" className="btn-ghost w-full justify-center !py-2.5 !text-xs">
                        <CreditCard size={14} /> PayPal — send ${amount}
                      </a>
                    )}
                    {MANUAL_PAY.zelle && (
                      <p className="text-center text-xs leading-relaxed text-muted">
                        Zelle <strong>${amount}</strong> to <strong>{MANUAL_PAY.zelle}</strong> from your bank app
                      </p>
                    )}
                  </div>
                )}
                <p className="mt-2 text-center text-[11px] text-muted">Prefer to talk first? {SITE.phone}</p>
              </div>
            ) : (
              <button onClick={placeOrder} className="btn-ember mt-5 w-full justify-center !py-3.5">
                <CreditCard size={16} /> {stripeLive === true || payLinkLive ? "Continue to secure checkout" : "Submit order request"}
              </button>
            )}
            {orderResult && (
              <div className="mt-4 rounded-xl border border-line bg-paper-2 p-4">
                <p className="text-xs leading-relaxed text-ink/80">{orderResult}</p>
                {portalOrderId && <Link
                  to={`/portal?order=${encodeURIComponent(portalOrderId)}`}
                  className="mt-3 inline-flex items-center gap-1.5 font-display text-xs font-bold text-go hover:underline"
                >
                  Open your order portal <ArrowRight size={12} />
                </Link>}
              </div>
            )}
            <p className="mt-3 text-center text-[11px] text-muted">A Stripe return URL does not confirm payment; verify the order status in the portal. Work starts only after scope, payment, and timing are confirmed. The manifest checksums do not prove factual accuracy. Questions? {SITE.phone}.</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Step 1: the business type, chosen before anything is built ──────
 * The single highest-value question in the whole flow. Every industry,
 * one tap each, plus a "we think you're X" match from the brief so the
 * right answer is already highlighted when the name is typed. */
function IndustryPicker({
  value,
  hint,
  onPick,
}: {
  value: string;
  hint: string | null;
  onPick: (templateId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = getTemplate(value);
  const industries = industryList();
  const hintIndustry = hint ? templates.find((t) => t.id === hint) : undefined;

  return (
    <div className="fm-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mlabel">Step 1 — what do you do?</p>
          <p className="mt-1 text-sm text-muted">
            This picks the layout, the words and the photography. Everything else is built on top.
          </p>
        </div>
      </div>

      {hintIndustry && hintIndustry.id !== value && (
        <button
          onClick={() => onPick(hintIndustry.id)}
          className="mt-4 flex w-full items-center justify-between gap-3 rounded-xl border border-ember bg-ember/5 px-4 py-3 text-left transition hover:bg-ember/10"
        >
          <span className="text-xs text-ink/80">
            From your brief, this looks like a{" "}
            <strong className="font-display">{hintIndustry.industry.toLowerCase()}</strong> business.
          </span>
          <span className="shrink-0 font-display text-xs font-bold text-ember">Use it</span>
        </button>
      )}

      <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-paper-2 px-4 py-3">
        <Store size={15} className="shrink-0 text-ember" />
        <span className="min-w-0 flex-1 truncate text-sm">
          <span className="text-muted">Building as</span>{" "}
          <strong className="font-display">{current.name}</strong>{" "}
          <span className="text-muted">· {current.industry}</span>
        </span>
        <button
          onClick={() => setOpen((v) => !v)}
          className="shrink-0 font-display text-xs font-bold text-ember hover:underline"
          aria-expanded={open}
        >
          {open ? "Close" : "Change"}
        </button>
      </div>

      {open && (
        <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-line bg-white p-2">
          <div className="flex flex-wrap gap-1.5">
            {industries.map((ind) => {
              const first = templates.find((t) => t.industry === ind);
              if (!first) return null;
              const active = first.industry === current.industry;
              return (
                <button
                  key={ind}
                  onClick={() => { onPick(first.id); setOpen(false); }}
                  className={cn(
                    "rounded-full border px-3 py-1.5 font-display text-[11px] font-bold transition",
                    active ? "border-ember bg-ember text-white" : "border-line text-muted hover:border-ember hover:text-ember"
                  )}
                >
                  {ind}
                  {hintIndustry?.industry === ind && !active && <span className="ml-1 text-go">●</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-3 px-1 text-[10px] leading-relaxed text-muted">
            {templates.filter((t) => t.industry === current.industry).length} design
            {templates.filter((t) => t.industry === current.industry).length === 1 ? "" : "s"} in{" "}
            {current.industry} — you can switch look after the build in Forge Mode.
          </p>
        </div>
      )}
    </div>
  );
}

/* ── Manual fill form: every field maps 1:1 into the template. No AI. ── */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-display text-[11px] font-bold uppercase tracking-wider text-muted">{label}</span>
      {children}
    </label>
  );
}

function ManualForm({
  manual,
  setManual,
  onApply,
  hasPreview,
}: {
  manual: ManualBrief;
  setManual: (m: ManualBrief) => void;
  onApply: () => void;
  hasPreview: boolean;
}) {
  const set = (patch: Partial<ManualBrief>) => setManual({ ...manual, ...patch });

  return (
    <form
      className="fm-card space-y-4 border-go/40 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        onApply();
      }}
    >
      <div className="flex items-center justify-between">
        <p className="mlabel">Your words — placed directly</p>
        <span className="rounded-full bg-go/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-go">
          No AI
        </span>
      </div>

      <Field label="Business name">
        <input className="fm-input" placeholder="Your business name" value={manual.businessName} onChange={(e) => set({ businessName: e.target.value })} />
      </Field>
      <Field label="Headline — the big promise at the top">
        <input className="fm-input" placeholder="Done right, every time." value={manual.tagline} onChange={(e) => set({ tagline: e.target.value })} />
      </Field>
      <Field label="Intro — one or two sentences under the headline">
        <textarea className="fm-input" rows={2} placeholder="A short sentence about what you do and why people come to you." value={manual.intro} onChange={(e) => set({ intro: e.target.value })} />
      </Field>
      <Field label="About — your story, in your words">
        <textarea className="fm-input" rows={3} placeholder="How long you've been around, what makes you different." value={manual.about} onChange={(e) => set({ about: e.target.value })} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Phone">
          <input className="fm-input" placeholder="(xxx) xxx-xxxx" value={manual.phone} onChange={(e) => set({ phone: e.target.value })} />
        </Field>
        <Field label="Email">
          <input className="fm-input" placeholder="you@example.com" value={manual.email} onChange={(e) => set({ email: e.target.value })} />
        </Field>
      </div>
      <Field label="Physical address">
        <input className="fm-input" placeholder="Street, City, State ZIP" value={manual.address} onChange={(e) => set({ address: e.target.value })} />
      </Field>

      {/* services */}
      <div>
        <p className="mb-2 font-display text-[11px] font-bold uppercase tracking-wider text-muted">
          Services / menu items — name, price, a line about each
        </p>
        <div className="space-y-2">
          {manual.services.map((s, i) => (
            <div key={i} className="rounded-xl border border-line bg-paper-2/50 p-3">
              <div className="flex gap-2">
                <input
                  className="fm-input !py-2 text-sm"
                  placeholder={`Service ${i + 1} — e.g. Skin Fade`}
                  value={s.name}
                  onChange={(e) => {
                    const services = manual.services.map((row, j) => (j === i ? { ...row, name: e.target.value } : row));
                    set({ services });
                  }}
                />
                <input
                  className="fm-input !w-24 shrink-0 !py-2 text-sm"
                  placeholder="$30"
                  value={s.price || ""}
                  onChange={(e) => {
                    const services = manual.services.map((row, j) => (j === i ? { ...row, price: e.target.value } : row));
                    set({ services });
                  }}
                />
                {manual.services.length > 1 && (
                  <button
                    type="button"
                    title="Remove"
                    onClick={() => set({ services: manual.services.filter((_, j) => j !== i) })}
                    className="grid w-9 shrink-0 place-items-center rounded-lg border border-line text-muted hover:border-red-400 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <input
                className="fm-input mt-2 !py-2 text-sm"
                placeholder="One line about it — e.g. Tight blend, straight razor, cold towel."
                value={s.desc}
                onChange={(e) => {
                  const services = manual.services.map((row, j) => (j === i ? { ...row, desc: e.target.value } : row));
                  set({ services });
                }}
              />
            </div>
          ))}
        </div>
        {manual.services.length < 8 && (
          <button
            type="button"
            onClick={() => set({ services: [...manual.services, { name: "", desc: "", price: "" }] })}
            className="mt-2 flex items-center gap-1.5 font-display text-xs font-bold text-go hover:underline"
          >
            <Plus size={13} /> Add another service
          </button>
        )}
      </div>

      {/* hours */}
      <div>
        <p className="mb-2 font-display text-[11px] font-bold uppercase tracking-wider text-muted">Hours</p>
        <div className="space-y-2">
          {manual.hours.map((h, i) => (
            <div key={i} className="flex gap-2">
              <input
                className="fm-input !py-2 text-sm"
                placeholder="Monday – Friday"
                value={h.days}
                onChange={(e) => {
                  const hours = manual.hours.map((row, j) => (j === i ? { ...row, days: e.target.value } : row));
                  set({ hours });
                }}
              />
              <input
                className="fm-input !py-2 text-sm"
                placeholder="8:00 AM – 6:00 PM"
                value={h.time}
                onChange={(e) => {
                  const hours = manual.hours.map((row, j) => (j === i ? { ...row, time: e.target.value } : row));
                  set({ hours });
                }}
              />
              {manual.hours.length > 1 && (
                <button
                  type="button"
                  title="Remove"
                  onClick={() => set({ hours: manual.hours.filter((_, j) => j !== i) })}
                  className="grid w-9 shrink-0 place-items-center rounded-lg border border-line text-muted hover:border-red-400 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
        {manual.hours.length < 5 && (
          <button
            type="button"
            onClick={() => set({ hours: [...manual.hours, { days: "", time: "" }] })}
            className="mt-2 flex items-center gap-1.5 font-display text-xs font-bold text-go hover:underline"
          >
            <Plus size={13} /> Add hours row
          </button>
        )}
      </div>

      <button type="submit" className="btn-ember w-full justify-center">
        <PenLine size={16} /> {hasPreview ? "Update my preview" : "Put my words in"}
      </button>
      <p className="text-center text-[11px] leading-relaxed text-muted">
        Blank fields use the template's sample words — and anything can still be
        reworded letter-by-letter in Forge Mode.
      </p>
    </form>
  );
}

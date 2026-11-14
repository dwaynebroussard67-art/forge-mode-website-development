import type { LucideIcon } from "lucide-react";
import pricing from "../config/pricing.json";
import { BarChart3, CalendarDays, FileText, Globe2, Images, Languages, LayoutDashboard, LockKeyhole, Mail, MapPin, MessageCircle, MousePointerClick, Palette, QrCode, Search, Share2, ShieldCheck, ShoppingBag, Sparkles, Star, Users, Video, WandSparkles, Workflow, Zap } from "lucide-react";

export type FeatureTier = "core" | "growth" | "pro" | "founder";
export type FeatureCategory = "Growth" | "Conversion" | "Content" | "Business" | "Trust" | "Design";

export interface ClosetFeature {
  id: string;
  name: string;
  description: string;
  category: FeatureCategory;
  tier: FeatureTier;
  icon: LucideIcon;
  state: "ready" | "beta" | "roadmap";
  evidence: string;
}

export const FEATURE_TIERS: { id: FeatureTier; name: string; short: string }[] = [
  { id: "core", name: "Included", short: "Available tools · no extra charge" },
  { id: "growth", name: "Builder", short: "Future lead and campaign tools" },
  { id: "pro", name: "Partner", short: "Future automation tools" },
  { id: "founder", name: "Founder", short: "Future advanced tools" },
];

export const TIER_RANK: Record<FeatureTier, number> = { core: 0, growth: 1, pro: 2, founder: 3 };

/* The closet is intentionally evidence-led. “Ready” means the generated site already
 * has the underlying block or export behavior. Beta items are configurable previews.
 * Roadmap items are visible so the catalog never pretends unfinished integrations ship. */
export const FEATURE_CLOSET: ClosetFeature[] = [
  { id: "social-share", name: "Growth Share Kit", description: "Native sharing, channel fallbacks, tagged links and page-specific social previews.", category: "Growth", tier: "core", icon: Share2, state: "ready", evidence: "Frequently valued: easy distribution and integrated marketing." },
  { id: "seo-basics", name: "SEO Launch Pack", description: "Titles, descriptions, canonical controls, social metadata and publish checks.", category: "Growth", tier: "core", icon: Search, state: "ready", evidence: "Guided SEO and launch checklists reduce setup friction." },
  { id: "lead-form", name: "Lead Capture Form", description: "Not available yet: business-directed delivery needs a verified recipient and a tested server-side mail path. No inquiry form ships until that exists.", category: "Conversion", tier: "core", icon: FileText, state: "roadmap", evidence: "The current endpoint stores inquiries internally and does not deliver them to the business." },
  { id: "mobile", name: "Responsive Guardrails", description: "Mobile, tablet and desktop layouts with safe template structure.", category: "Design", tier: "core", icon: Palette, state: "ready", evidence: "Customers consistently favor polished output without design expertise." },
  { id: "map", name: "Location & Directions", description: "Address and phone details with an external directions link based on the address supplied in the brief. No embedded map is included.", category: "Business", tier: "core", icon: MapPin, state: "ready", evidence: "Rendered contact pages show an external directions link when a non-placeholder address is supplied." },
  { id: "testimonials", name: "Reviews & Social Proof", description: "Testimonial cards, star ratings and trust-focused layouts.", category: "Trust", tier: "core", icon: Star, state: "ready", evidence: "Social proof is a repeatable conversion pattern across business sites." },
  { id: "gallery", name: "Smart Gallery", description: "Responsive image gallery with captions and business-specific presentation.", category: "Content", tier: "core", icon: Images, state: "ready", evidence: "Visual businesses strongly favor polished galleries and templates." },
  { id: "faq", name: "FAQ Builder", description: "Expandable, accessible answers that remove objections before contact.", category: "Content", tier: "core", icon: MessageCircle, state: "ready", evidence: "Reusable page sections are repeatedly praised for launch speed." },

  { id: "sticky-cta", name: "Sticky Conversion Bar", description: "Keep the primary call to action visible as visitors browse.", category: "Conversion", tier: "growth", icon: MousePointerClick, state: "beta", evidence: "Sticky bars and popups are standard conversion-builder favorites." },
  { id: "campaign-links", name: "Campaign Link Builder", description: "Generate UTM-tagged links by channel, partner and creative.", category: "Growth", tier: "growth", icon: QrCode, state: "beta", evidence: "Attribution closes the gap between publishing and measurable growth." },
  { id: "social-copy", name: "Channel Copy Studio", description: "Distinct drafts for LinkedIn, X, Facebook, email and community posts.", category: "Growth", tier: "growth", icon: WandSparkles, state: "beta", evidence: "AI copy assistance is now expected, but channel context matters." },
  { id: "booking", name: "Booking & Scheduling", description: "Appointment request flow for service businesses with calendar-ready handoff.", category: "Business", tier: "growth", icon: CalendarDays, state: "roadmap", evidence: "Integrated scheduling is heavily favored by service businesses." },
  { id: "newsletter", name: "Email Signup & Welcome", description: "Subscriber capture, consent language and welcome-message workflow.", category: "Growth", tier: "growth", icon: Mail, state: "roadmap", evidence: "Email campaigns and automations are repeatedly praised in reviews." },
  { id: "blog", name: "Blog & Collections", description: "Structured posts, categories, author details and scheduled publishing.", category: "Content", tier: "growth", icon: FileText, state: "roadmap", evidence: "CMS collections are a major reason teams select professional builders." },
  { id: "analytics", name: "Conversion Dashboard", description: "Visits, CTA clicks, forms and campaign attribution in one view.", category: "Growth", tier: "growth", icon: BarChart3, state: "roadmap", evidence: "Users favor native analytics that connect pages to outcomes." },
  { id: "chat", name: "Visitor Chat", description: "Business-hours chat and message capture with clear availability.", category: "Conversion", tier: "growth", icon: MessageCircle, state: "roadmap", evidence: "Fast visitor interaction is valued by local-service operators." },

  { id: "experiments", name: "A/B Experiments", description: "Test headlines, offers and social cards against a declared metric.", category: "Growth", tier: "pro", icon: Workflow, state: "roadmap", evidence: "A/B testing is among the most praised landing-page features." },
  { id: "heatmaps", name: "Engagement Map", description: "Privacy-aware interaction summaries for clicks and page depth.", category: "Growth", tier: "pro", icon: LayoutDashboard, state: "roadmap", evidence: "Heatmaps help teams understand behavior without guessing." },
  { id: "payments", name: "Payments & Deposits", description: "Sell an item, accept a deposit or connect a paid booking through Stripe.", category: "Business", tier: "pro", icon: ShoppingBag, state: "roadmap", evidence: "Integrated commerce and payments are consistently favored all-in-one tools." },
  { id: "members", name: "Members & Gated Content", description: "Accounts, protected pages and role-aware content access.", category: "Business", tier: "pro", icon: Users, state: "roadmap", evidence: "Portals and role-based access drive high ratings for business app builders." },
  { id: "automations", name: "Workflow Automations", description: "Trigger approved email, CRM and webhook actions from customer events.", category: "Business", tier: "pro", icon: Zap, state: "roadmap", evidence: "Visual workflows provide flexibility but must stay understandable." },
  { id: "localization", name: "Localization", description: "Translated page variants, locale URLs and regional SEO controls.", category: "Content", tier: "pro", icon: Languages, state: "roadmap", evidence: "Native localization is a leading feature in modern professional builders." },
  { id: "video", name: "Video & Motion Studio", description: "Optimized video sections, subtle transitions and reduced-motion fallbacks.", category: "Design", tier: "pro", icon: Video, state: "roadmap", evidence: "Users favor modern interaction polish when performance remains strong." },
  { id: "crm", name: "Lead CRM", description: "Pipeline, notes, status and source attached to every captured lead.", category: "Business", tier: "pro", icon: Users, state: "roadmap", evidence: "Integrated business data saves customers from stitching tools together." },

  { id: "ai-operator", name: "Growth Operator", description: "Recommend controlled improvements from measured page performance.", category: "Growth", tier: "founder", icon: Sparkles, state: "roadmap", evidence: "The strongest wedge is analysis plus approval, not unsupervised publishing." },
  { id: "personalization", name: "Audience Personalization", description: "Approved offer and content variants for known campaign audiences.", category: "Conversion", tier: "founder", icon: WandSparkles, state: "roadmap", evidence: "Personalization and smart traffic are praised by conversion teams." },
  { id: "roles", name: "Team Roles & Approvals", description: "Owner, editor and reviewer permissions with publish approval gates.", category: "Trust", tier: "founder", icon: LockKeyhole, state: "roadmap", evidence: "Collaboration, audit logs and governance matter as customers scale." },
  { id: "multisite", name: "Multi-site Command Center", description: "Manage locations, brands and client sites from one workspace.", category: "Business", tier: "founder", icon: Globe2, state: "roadmap", evidence: "Agencies favor reusable systems and multi-client management." },
  { id: "sentinel", name: "Sentinel Auto-Heal", description: "Future managed monitoring and reversible production repairs; this service is not offered yet.", category: "Trust", tier: "founder", icon: ShieldCheck, state: "roadmap", evidence: "Reliability and approved rollback are planned capabilities, not current delivery promises." },

  /* Research expansion — the second rack. These stay visible but cannot be
   * sold until their state advances to ready. */
  { id: "announcement", name: "Announcement & Promo Bar", description: "Scheduled notices, offers and emergency updates with dismissal controls.", category: "Conversion", tier: "core", icon: Zap, state: "roadmap", evidence: "Reusable promotion bars are a common conversion-builder favorite." },
  { id: "accessibility", name: "Accessibility Preferences", description: "Contrast, readable type, reduced motion and keyboard-first controls.", category: "Trust", tier: "core", icon: ShieldCheck, state: "roadmap", evidence: "Accessibility is moving from an audit item to product infrastructure." },
  { id: "dark-mode", name: "Light & Dark Themes", description: "Respect device preference while preserving contrast and brand tokens.", category: "Design", tier: "core", icon: Palette, state: "roadmap", evidence: "Preference-aware theming is now an expected interface behavior." },
  { id: "schema", name: "Structured Data Studio", description: "Local business, service, product, event and FAQ schema with validation.", category: "Growth", tier: "growth", icon: Search, state: "roadmap", evidence: "Structured facts improve machine readability and rich discovery." },
  { id: "aeo", name: "AI Search Readiness", description: "Audit clear answers, entities, citations and machine-readable page structure.", category: "Growth", tier: "growth", icon: Sparkles, state: "roadmap", evidence: "AEO and AI-referred traffic are becoming first-class growth channels." },
  { id: "ai-referrals", name: "AI Referral Analytics", description: "Separate visitors arriving from ChatGPT, Gemini, Claude and Perplexity.", category: "Growth", tier: "growth", icon: BarChart3, state: "roadmap", evidence: "Leading analytics products now report AI-referred traffic separately." },
  { id: "goal-map", name: "Business Goal Map", description: "Declare bookings, leads or revenue as the site's north-star outcomes.", category: "Growth", tier: "growth", icon: MousePointerClick, state: "roadmap", evidence: "Goal-aware analytics makes optimization relevant to the business." },
  { id: "funnel", name: "Visual Funnel Builder", description: "Connect landing pages, forms, offers and follow-ups as one journey.", category: "Conversion", tier: "growth", icon: Workflow, state: "roadmap", evidence: "Customers value seeing the complete path instead of isolated pages." },
  { id: "multistep-form", name: "Smart Multi-step Forms", description: "Conditional questions, progress, save-and-resume and spam protection.", category: "Conversion", tier: "growth", icon: FileText, state: "roadmap", evidence: "Short, guided flows reduce form friction for complex requests." },
  { id: "calculator", name: "Quote & Savings Calculator", description: "Configurable estimates, comparisons and lead capture without custom code.", category: "Conversion", tier: "growth", icon: BarChart3, state: "roadmap", evidence: "Interactive tools create utility and qualify buyer intent." },
  { id: "quiz", name: "Quiz & Recommendation Flow", description: "Guide visitors toward the right service, plan or product.", category: "Conversion", tier: "growth", icon: Sparkles, state: "roadmap", evidence: "Guided recommendations turn broad catalogs into manageable decisions." },
  { id: "reviews-sync", name: "Review Feed Sync", description: "Moderated, source-labeled reviews with stale-data handling.", category: "Trust", tier: "growth", icon: Star, state: "roadmap", evidence: "Verified social proof is more credible than anonymous testimonials." },
  { id: "credentials", name: "Credentials & Proof Vault", description: "Licenses, insurance, certifications and expiration reminders.", category: "Trust", tier: "growth", icon: ShieldCheck, state: "roadmap", evidence: "Service buyers need verifiable reasons to trust a provider." },
  { id: "events", name: "Events & Registration", description: "Event listings, capacity, reminders, calendar files and attendee capture.", category: "Business", tier: "growth", icon: CalendarDays, state: "roadmap", evidence: "Events are a recurring requirement across community and service sites." },
  { id: "menus", name: "Dynamic Menu & Price List", description: "Structured items, availability, dietary tags and scheduled pricing.", category: "Business", tier: "growth", icon: FileText, state: "roadmap", evidence: "Restaurants and service businesses need updates without redesigns." },
  { id: "before-after", name: "Before & After Stories", description: "Accessible comparison sliders with captions and outcome context.", category: "Content", tier: "growth", icon: Images, state: "roadmap", evidence: "Transformation proof is especially effective for local services." },
  { id: "case-studies", name: "Case Study Builder", description: "Reusable challenge, approach, evidence and results structure.", category: "Content", tier: "growth", icon: FileText, state: "roadmap", evidence: "Structured proof supports trust, sales and AI-readable expertise." },
  { id: "qr-studio", name: "QR Campaign Studio", description: "Trackable QR codes for print, storefronts, events and merchandise.", category: "Growth", tier: "growth", icon: QrCode, state: "roadmap", evidence: "Offline-to-online attribution is useful for local businesses." },
  { id: "referrals", name: "Referral & Loyalty Program", description: "Track advocates, rewards, credits and qualified referrals.", category: "Growth", tier: "pro", icon: Users, state: "roadmap", evidence: "Customer advocacy can become a lower-cost acquisition channel." },
  { id: "abandoned", name: "Abandoned Lead Recovery", description: "Consent-aware reminders when a visitor leaves a qualified flow unfinished.", category: "Conversion", tier: "pro", icon: Mail, state: "roadmap", evidence: "Recovery automation is valuable when it is transparent and restrained." },
  { id: "inventory", name: "Inventory & Availability", description: "Stock, service capacity and low-availability alerts across channels.", category: "Business", tier: "pro", icon: ShoppingBag, state: "roadmap", evidence: "Real-time operational truth prevents failed customer promises." },
  { id: "subscriptions", name: "Subscriptions & Recurring Billing", description: "Recurring products, memberships, pause rules and billing history.", category: "Business", tier: "pro", icon: ShoppingBag, state: "roadmap", evidence: "Recurring revenue is a high-value extension of integrated payments." },
  { id: "invoices", name: "Quotes, Invoices & Deposits", description: "Move an accepted estimate into a deposit and payment record.", category: "Business", tier: "pro", icon: FileText, state: "roadmap", evidence: "Service businesses favor fewer disconnected administrative tools." },
  { id: "customer-portal", name: "Customer Portal", description: "Secure project status, files, invoices, messages and appointment history.", category: "Business", tier: "pro", icon: LockKeyhole, state: "roadmap", evidence: "Portals are among the highest-rated uses for no-code app builders." },
  { id: "data-connectors", name: "Live Data Connectors", description: "Approved sync with Sheets, Airtable, SQL, APIs and webhooks.", category: "Business", tier: "pro", icon: Workflow, state: "roadmap", evidence: "Data-to-app speed is Glide and Softr's strongest customer benefit." },
  { id: "search", name: "Semantic Site Search", description: "Meaning-aware search across pages, services, products and help content.", category: "Content", tier: "pro", icon: Search, state: "roadmap", evidence: "Intent-aware retrieval reduces navigation friction on larger sites." },
  { id: "content-calendar", name: "Content Calendar", description: "Plan, approve and schedule site, email and social releases together.", category: "Content", tier: "pro", icon: CalendarDays, state: "roadmap", evidence: "Connected content operations reduce repetitive publishing work." },
  { id: "asset-studio", name: "Brand Asset Studio", description: "Crop, resize, compress, remove backgrounds and generate variants.", category: "Design", tier: "pro", icon: Images, state: "roadmap", evidence: "Integrated media editing is repeatedly praised for saving time." },
  { id: "design-tokens", name: "Design Token System", description: "Sitewide color, type, spacing and component rules with safe updates.", category: "Design", tier: "pro", icon: Palette, state: "roadmap", evidence: "Reusable design systems let large template libraries stay coherent." },
  { id: "branching", name: "Branches & Visual Diffs", description: "Try changes away from production, compare them and merge after approval.", category: "Trust", tier: "pro", icon: Workflow, state: "roadmap", evidence: "Branching and review are emerging as standard AI-site safety controls." },
  { id: "passkeys", name: "Passkey Sign-in", description: "Phishing-resistant account access using device biometrics or PIN.", category: "Trust", tier: "pro", icon: LockKeyhole, state: "roadmap", evidence: "Passkeys are replacing passwords for lower-friction secure login." },
  { id: "pwa", name: "Installable Offline App", description: "Add-to-home-screen, cached essentials, offline state and push opt-in.", category: "Business", tier: "pro", icon: Globe2, state: "roadmap", evidence: "Progressive web apps close part of the gap between sites and native apps." },
  { id: "webmcp", name: "Agent-ready Site Tools", description: "Expose approved site actions to AI agents through structured tool contracts.", category: "Business", tier: "founder", icon: Workflow, state: "roadmap", evidence: "WebMCP is exploring deterministic agent interaction beyond screen scraping." },
  { id: "agent-commerce", name: "Agentic Commerce Feed", description: "Machine-readable catalog, availability and checkout handoff for AI shoppers.", category: "Business", tier: "founder", icon: ShoppingBag, state: "roadmap", evidence: "Commerce discovery is expanding into agent-mediated channels." },
  { id: "generative-ui", name: "Intent-built Visitor UI", description: "Assemble approved components around a visitor's stated goal, with user control.", category: "Conversion", tier: "founder", icon: Sparkles, state: "roadmap", evidence: "Generative interfaces are moving from static personalization toward intent." },
  { id: "multimodal", name: "Voice, Camera & Text Intake", description: "Let customers describe a need by speaking, typing or submitting an image.", category: "Conversion", tier: "founder", icon: Video, state: "roadmap", evidence: "Multimodal input can reduce friction when forms are a poor fit." },
  { id: "local-ai", name: "Private On-device AI", description: "Run supported classification and assistance locally when devices allow it.", category: "Trust", tier: "founder", icon: ShieldCheck, state: "roadmap", evidence: "WebGPU is making private browser-side inference more practical." },
  { id: "predictive-a11y", name: "Predictive Accessibility", description: "Flag likely focus, contrast and cognitive-load problems before publishing.", category: "Trust", tier: "founder", icon: ShieldCheck, state: "roadmap", evidence: "Accessibility review is shifting earlier into the design workflow." },
  { id: "privacy-analytics", name: "Consent-aware Analytics", description: "First-party measurement, retention controls and regional consent policies.", category: "Trust", tier: "founder", icon: BarChart3, state: "roadmap", evidence: "Privacy-respecting measurement is replacing indiscriminate visitor tracking." },
  { id: "performance-budget", name: "Performance Budget Guard", description: "Block oversized media or scripts from silently degrading the live site.", category: "Trust", tier: "founder", icon: Zap, state: "roadmap", evidence: "A large feature catalog needs hard performance boundaries." },
  { id: "adaptive-delivery", name: "Network-aware Delivery", description: "Serve media and effects according to device and connection capability.", category: "Design", tier: "founder", icon: Globe2, state: "roadmap", evidence: "Adaptive delivery preserves polish without excluding slower devices." },
  { id: "spatial-preview", name: "3D & AR Product Preview", description: "Optional WebGPU/WebXR product visualization with accessible fallback.", category: "Design", tier: "founder", icon: Images, state: "roadmap", evidence: "Browser graphics are becoming viable for useful immersive previews." },
];

export const DEFAULT_FEATURES = FEATURE_CLOSET.filter((f) => f.tier === "core" && f.state === "ready").map((f) => f.id);

/* ── What a feature costs ───────────────────────────────────────────
 * A closet with no prices is a wishlist. These reuse the shop's own
 * addition pricing (pricing.json) rather than inventing a second scale:
 *
 *   core + ready   → included in every build          $0
 *   growth + live  → the standard feature add-on      $150
 *   pro / founder  → scoped work, custom-build floor  $500
 *   roadmap        → not sellable at any price
 *
 * `includedIn` is the sentence the customer reads on the card and in the
 * portal, so the same words are used everywhere.                     */

export const FEATURE_ADDON_PRICE = pricing.featureAddonPrice;
export const FEATURE_CUSTOM_FLOOR = pricing.featureCustomFloor;
const FEATURE_PRICES = pricing.featurePrices as Record<string, number>;

export interface FeaturePrice {
  /** dollars added to the order (0 = included) */
  price: number;
  /** the card's price line, e.g. "Included in every build" */
  label: string;
  /** can this be added to an order right now? */
  orderable: boolean;
}

export function featurePrice(f: ClosetFeature): FeaturePrice {
  const configuredPrice = FEATURE_PRICES[f.id];
  if (f.state === "roadmap") {
    return { price: 0, label: "Coming — not sold yet", orderable: false };
  }
  if (f.state === "beta") {
    return { price: 0, label: "Beta preview — not orderable", orderable: false };
  }
  if (configuredPrice === undefined) {
    return { price: 0, label: "Not configured — not sold yet", orderable: false };
  }
  if (configuredPrice === 0) {
    return { price: 0, label: "Included in every build", orderable: true };
  }
  if (f.tier === "founder") {
    return { price: configuredPrice, label: `Custom — from $${configuredPrice}`, orderable: true };
  }
  return { price: configuredPrice, label: `$${configuredPrice} add-on`, orderable: true };
}

export function featureIncludedIn(f: ClosetFeature): string {
  if (f.tier === "core") return "every build";
  const t = FEATURE_TIERS.find((x) => x.id === f.tier);
  return t ? `${t.name} plan` : "Builder plan";
}

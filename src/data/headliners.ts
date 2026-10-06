/* ── Ready-to-personalize Headliners ─────────────────────────────────
 * One distinct South Louisiana design per size tier. A headliner points
 * to a real Theme and enters the existing Builder with its package size
 * preselected; pricing always comes from config/site.ts.               */

export const HEADLINER_TIERS = {
  "big-dog": { label: "Big Dog", pages: 10 },
  big: { label: "Big", pages: 7 },
  stout: { label: "Stout", pages: 4 },
  stocky: { label: "Stocky", pages: 3 },
} as const;

export type HeadlinerTierId = keyof typeof HEADLINER_TIERS;

export interface Headliner {
  templateId: string;
  tier: HeadlinerTierId;
  /** Customer-facing reason this fully rendered starting point is useful. */
  pitch: string;
}

export const HEADLINERS: readonly Headliner[] = [
  {
    templateId: "charter-tide-table",
    tier: "big-dog",
    pitch: "A full charter presence for trip options, guide details, launch information, seasonal notes, and guest questions.",
  },
  {
    templateId: "swamp-stillwater-passage",
    tier: "big",
    pitch: "A deeper tour site for routes, photos, group planning, guide information, and practical visitor details.",
  },
  {
    templateId: "music-saturday-set",
    tier: "stout",
    pitch: "A focused dance-hall site built around the event calendar, music, and the details guests need before they go.",
  },
  {
    templateId: "storm-parish-ready",
    tier: "stocky",
    pitch: "A concise service site for generator assessments, storm-prep options, and a clear request-a-quote path.",
  },
];

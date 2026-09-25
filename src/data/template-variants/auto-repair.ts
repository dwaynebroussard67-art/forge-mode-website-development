import type { TemplateVariantSeed } from "./types";

// Alternate designs for the `auto-repair` industry foundation.
export const autorepairVariants: TemplateVariantSeed[] = [
  { baseId: "auto-repair", id: "repair-garageworks", name: "Garage Works", mood: "Honest & hands-on", blurb: "A dependable neighborhood-garage feel for diagnostics, maintenance and no-surprise estimates.", accents: ["#ff6b42", "#9b3825", "#285a70", "#d0b36c"] },
  { baseId: "auto-repair", id: "repair-motorunion", name: "Motor Union", mood: "Built to last", blurb: "A confident, established-shop look for mechanics with long-time customers and a full calendar.", accents: ["#eab35e", "#82442f", "#345a6a", "#c2a052"] },
  { baseId: "auto-repair", id: "repair-clearcheck", name: "Clear Check", mood: "Modern & transparent", blurb: "Bright, reassuring service cards for shops that explain the diagnosis before the repair.", accents: ["#74c1d0", "#386d78", "#1a687b", "#d4a943"] },
  { baseId: "auto-repair", id: "repair-pitlane", name: "Pit Lane", mood: "Fast & focused", blurb: "A sharp, action-led layout for inspections, tires, oil changes and the quick jobs that keep people rolling.", accents: ["#f07a50", "#a3402b", "#1e6d80", "#e5b63f"] },
];

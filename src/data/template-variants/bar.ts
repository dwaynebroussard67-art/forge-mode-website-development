import type { TemplateVariantSeed } from "./types";

// Alternate designs for the `bar` industry foundation.
export const barVariants: TemplateVariantSeed[] = [
  { baseId: "bar", id: "bar-neonparish", name: "Neon Parish", mood: "After-dark glow", blurb: "A high-energy night-out page for cold drinks, late hours, live music and weekly happenings.", accents: ["#ff70a7", "#a93f67", "#6a59a1", "#e0a741"] },
  { baseId: "bar", id: "bar-housepour", name: "House Pour", mood: "Cocktail & craft", blurb: "A more considered lounge identity for cocktail lists, reservations and a good reason to stay awhile.", accents: ["#ed9fbd", "#92475d", "#655c8c", "#c99d55"] },
  { baseId: "bar", id: "bar-gameon", name: "Game On", mood: "Sports & social", blurb: "Big, readable event calls to action for game-day specials, watch parties and neighborhood teams.", accents: ["#ff83a2", "#a54152", "#575aa0", "#e9b042"] },
  { baseId: "bar", id: "bar-backroom", name: "The Backroom", mood: "Low-lit & intimate", blurb: "A darker, understated direction for a neighborhood bar where the best nights start with regulars.", accents: ["#e6a07c", "#8c4c45", "#675887", "#c69b52"] },
];

import type { TemplateVariantSeed } from "./types";

// Alternate designs for the `barber` industry foundation.
export const barberVariants: TemplateVariantSeed[] = [
  { baseId: "barber", id: "barber-nightshift", name: "Nightshift", mood: "After-hours edge", blurb: "Low light, warm metal and a confident booking path for shops that keep the chairs moving past five.", accents: ["#e7b95f", "#954735", "#275b67", "#d6c46a"] },
  { baseId: "barber", id: "barber-heritage", name: "The Heritage Club", mood: "Old-school polish", blurb: "A neighborhood-club feel for classic cuts, familiar faces and a little well-earned ritual.", accents: ["#c6a36b", "#704a35", "#345766", "#bfa265"] },
  { baseId: "barber", id: "barber-freshcut", name: "Fresh Cut", mood: "Clean & contemporary", blurb: "Bright, direct and mobile-first, with the work and the booking button doing the talking.", accents: ["#91c9d4", "#416f76", "#216171", "#e2bb50"] },
  { baseId: "barber", id: "barber-championship", name: "Championship", mood: "Bold & athletic", blurb: "Big type and punchy contrast for a crew that treats every lineup like game day.", accents: ["#efb33f", "#a64a33", "#28758a", "#f1c644"] },
];

import type { Theme } from "../lib/types";
import type { TemplateVariantSeed } from "./template-variants/types";
import { barberVariants } from "./template-variants/barber";
import { dinerVariants } from "./template-variants/diner";
import { salonVariants } from "./template-variants/salon";
import { tradesVariants } from "./template-variants/trades";
import { autoVariants } from "./template-variants/auto";
import { autorepairVariants } from "./template-variants/auto-repair";
import { butcherVariants } from "./template-variants/butcher";
import { dentalVariants } from "./template-variants/dental";
import { lawVariants } from "./template-variants/law";
import { fitnessVariants } from "./template-variants/fitness";
import { bakeryVariants } from "./template-variants/bakery";
import { landscapeVariants } from "./template-variants/landscape";
import { churchVariants } from "./template-variants/church";
import { boutiqueVariants } from "./template-variants/boutique";
import { tattooVariants } from "./template-variants/tattoo";
import { petsVariants } from "./template-variants/pets";
import { seafoodVariants } from "./template-variants/seafood";
import { barVariants } from "./template-variants/bar";
import { cleaningVariants } from "./template-variants/cleaning";
import { childcareVariants } from "./template-variants/childcare";

/**
 * Curated variants, imported by category so contributors can work in separate
 * files and reduce merge conflicts. Keep the foundation order stable.
 */
export const templateVariantSeeds: TemplateVariantSeed[] = [
  barberVariants,
  dinerVariants,
  salonVariants,
  tradesVariants,
  autoVariants,
  autorepairVariants,
  butcherVariants,
  dentalVariants,
  lawVariants,
  fitnessVariants,
  bakeryVariants,
  landscapeVariants,
  churchVariants,
  boutiqueVariants,
  tattooVariants,
  petsVariants,
  seafoodVariants,
  barVariants,
  cleaningVariants,
  childcareVariants
].flat();

/** Builds an alternate theme by borrowing the trusted industry imagery and copy. */
export function buildTemplateVariant(seed: TemplateVariantSeed, base: Theme): Theme {
  const skins = [
    { bg: "#151417", surface: "#211f22", text: "#f5f0e8", muted: "#aaa298", dark: "#0c0b0d", onDark: "#f5f0e8", onAccent: "#17130d" },
    { bg: "#faf7f1", surface: "#fffdf9", text: "#302720", muted: "#786c60", dark: "#291e18", onDark: "#f5eadb", onAccent: "#fffaf4" },
    { bg: "#f1f7f8", surface: "#ffffff", text: "#1b303a", muted: "#637780", dark: "#102a35", onDark: "#eaf5f7", onAccent: "#f7ffff" },
    { bg: "#11191b", surface: "#1a2527", text: "#edf4ef", muted: "#a0b1aa", dark: "#0b1112", onDark: "#edf4ef", onAccent: "#121b19" },
  ] as const;
  const fonts = [
    { display: "Barlow Condensed", body: "Work Sans" },
    { display: "DM Serif Display", body: "Manrope" },
    { display: "Outfit", body: "DM Sans" },
    { display: "Space Grotesk", body: "Inter" },
  ] as const;
  const radii = ["4px", "18px", "10px", "24px"] as const;
  const skinIndex = templateVariantSeeds
    .filter((candidate) => candidate.baseId === seed.baseId)
    .findIndex((candidate) => candidate.id === seed.id);
  const skinIndexSafe = Math.max(0, skinIndex) % skins.length;
  const skin = skins[skinIndexSafe];
  const { popular: _popular, ...industryTheme } = base;

  return {
    ...industryTheme,
    id: seed.id,
    name: seed.name,
    mood: seed.mood,
    blurb: seed.blurb,
    palette: {
      bg: skin.bg,
      surface: skin.surface,
      text: skin.text,
      muted: skin.muted,
      accent: seed.accents[skinIndexSafe],
      onAccent: skin.onAccent,
      dark: skin.dark,
      onDark: skin.onDark,
    },
    fonts: fonts[skinIndexSafe],
    radius: radii[skinIndexSafe],
  };
}

/** Shared contract for one curated alternate visual direction. */
export interface TemplateVariantSeed {
  baseId: string;
  id: string;
  name: string;
  mood: string;
  blurb: string;
  /** [night, warm editorial, cool modern, vivid] accent colors. */
  accents: readonly [string, string, string, string];
}

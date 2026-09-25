# Template library

The gallery contains curated visual directions for the 20 supported industries. Each direction reuses that industry's population copy and imagery, while changing its visual identity (palette, type pairing, corner treatment, name, and positioning). The builder independently supports one to ten pages, so page counts are not separate template records.

## Add a visual direction

Add one record to the relevant category file under `src/data/template-variants/` (for example, barbershop designs go in `barber.ts`):

```ts
{
  baseId: "barber", // one of the foundation IDs in src/data/templates.ts
  id: "barber-your-slug", // globally unique, lowercase kebab-case
  name: "A distinct gallery name",
  mood: "A short style label",
  blurb: "A specific, useful description of who this direction suits.",
  // [night, warm editorial, cool modern, vivid]; use readable contrast.
  accents: ["#e7b95f", "#954735", "#275b67", "#d6c46a"],
}
```

`src/data/templates.ts` builds the theme from its foundation, assigns one of the four visual skins, and checks for duplicate IDs. Keep the record in its category group so the skin sequence remains easy to understand. Make each name, mood, and description meaningfully distinct; avoid cloning a record just to increase the count.

The `baseId` must remain a supported foundation ID. Its industry must not change: the content engine, research-intel auto-picker, and server-side industry detector all use the foundation categories. A new industry is a separate cross-system change and should update those mappings as well.

## Verify a batch

```sh
npx tsc --noEmit
npm run build
```

The gallery search and industry filter pick up new variants automatically. Keep additions localized to the appropriate category file to reduce merge conflicts when multiple contributors are building out the catalog.

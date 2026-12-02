# Stitchbook

Unofficial fan tool for planning Stardew Valley outfits: preview hats, shirts, pants and hair on the farmer, then see what the outfit takes to make.

Not affiliated with or endorsed by ConcernedApe.

## Run it

```bash
npm install
npm run dev      # builds public/data + public/sdv from sdv-raw-assets/, then starts Vite
npm test         # materials logic
```

`sdv-raw-assets/` holds files unpacked with [StardewXnbHack](https://github.com/Pathoschild/StardewXnbHack). `scripts/build-manifest.mjs` turns them into `public/data/manifest.json` and copies the sprite sheets the site uses.

## Known gaps

- Boots are listed in the materials but not yet drawn on the farmer (needs shoe palette recolor).
- Skin and eye colors are not customizable yet.
- Layer offsets for shirt and hat are in `src/lib/render.ts` (`OFFSET`) and may need calibration.

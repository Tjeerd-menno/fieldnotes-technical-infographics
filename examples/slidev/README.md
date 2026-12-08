# Fieldnotes + Slidev

[Present the example deck](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/slides/) · [Download the PDF handout](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/slides/fieldnotes-async-requests.pdf)

The five-slide example explains asynchronous HTTP requests with an animated icon diagram, an API example, and speaker notes. The deck runs independently and installs the Fieldnotes React library from the pinned GitHub release.

## Run the starter

Copy this directory into your project or run these commands here. Use Node.js 22.22+, 24, or 26 on supported LTS/current lines.

```sh
npm ci
npm run dev
```

Open the address printed by Slidev. Use the arrow keys to advance and rewind. On “One request, two paths,” the first advance traces the worker and the second reveals the polling path. Use Slidev’s presenter view for notes.

## Add your own figures

1. Write your narrative and speaker notes in [slides.md](slides.md). Give each slide one job, such as introducing the actors, showing the handoff, or explaining an outcome.
2. Put your Fieldnotes React figures next to [figures/delivery.tsx](figures/delivery.tsx). For a figure with a reveal, accept a `stage?: number` prop and pass it to `StoryFigure` or `SpecFigure`. Use `staticMode={stage === undefined}` to display the complete figure when you leave the stage unset.
3. Keep [ReactFigure.vue](components/ReactFigure.vue) in the Slidev project's `components/` directory, then import your figure on the slide and pass Slidev's `$clicks` to it. Set `clicks` in the slide frontmatter to the index of the last stage, since the slide starts at stage zero.

```md
---
clicks: 2
---

<script setup>
import { DeliveryFigure } from './figures/delivery'
</script>

# One request, two paths

<ReactFigure :component="DeliveryFigure" :stage="$clicks" />
```

Keep React TSX files in `figures/`. The starter’s [Vite configuration](vite.config.ts) excludes that folder from Slidev’s Vue JSX transform, so Vite uses the React JSX settings in [tsconfig.json](tsconfig.json). Omit `:stage` for a complete illustration. To place a single static illustration in a deck without adding React, download a Fieldnotes SVG into Slidev's `public/` directory and reference it as a Markdown image with descriptive alt text. Copy the full SVG to retain icon attribution.

## Build and export

```sh
npm run check
npm run build
npm run export
npm run export -- --with-clicks --output slides-export-clicks.pdf
npm run export -- --format pptx --with-clicks false
```

Serve `dist/` over HTTP for the interactive deck. For a subdirectory, use `npm run build -- --base /your-folder/`. The starter uses hash URLs so individual slides can be shared on a static host. Slidev’s PDF includes the completed slides by default. Use `--with-clicks` to export the intermediate states too. PowerPoint export uses slide images with speaker notes. The live deck preserves motion. [Slidev hosting guide](https://sli.dev/guide/hosting) · [Slidev export guide](https://sli.dev/guide/exporting)

If Chromium is missing, run `npx playwright-chromium install chromium` before exporting.

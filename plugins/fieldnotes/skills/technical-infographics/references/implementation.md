# Rendering and verification

## Locate the renderer

For a process JSON destined for Markdown or Slidev, use the installed Fieldnotes CLI from the documentation repository. Run `npm exec -- fieldnotes validate process.json --json`, correct any reported field, then run `npm exec -- fieldnotes render process.json --out docs/figures/my-process --json`. Use the returned `files` paths to inspect the manual and exercise the slide. Edit the JSON to revise both outputs. The CLI ships in the library tarball built with `npm pack`.

In the Fieldnotes repository, use `packages/infographics` and the figures in `examples/`. In another React 19 project, check its manifest for `@fieldnotes/infographics`. If it needs the library, use a verified project tarball or run `npm ci` and `npm pack` in a separate Fieldnotes checkout, then install the tarball in the target project when dependency changes are in scope. Use the existing project entry point to render the figure. If you have no renderer and cannot add it, deliver the source and identify which renders you could exercise. [Fieldnotes repository and authoring guide](https://github.com/Tjeerd-menno/fieldnotes-technical-infographics#author-a-figure)

## Define and render

Treat external JSON as unknown and pass it to `parseFigure` from `@fieldnotes/infographics/core`. Both kinds need a lowercase hyphenated `id`, a `title`, and an accessible `description`. A `process` needs `steps` with `label` and `caption`. A `bars` definition needs a `unit` and `data` with `label` and finite, non-negative `value`. For example:

```tsx
import { parseFigure } from '@fieldnotes/infographics/core';
import { SpecFigure } from '@fieldnotes/infographics';
import '@fieldnotes/infographics/fonts.css';

const spec = parseFigure({
  kind: 'process',
  id: 'release-review',
  title: 'Review a release',
  description: 'A reviewer checks the evidence before recording a decision.',
  steps: [
    { label: 'Review evidence', caption: 'Read the verification results.' },
    { label: 'Record decision', caption: 'Capture the outcome and rationale.' }
  ]
});

export default function ReleaseReview() {
  return <SpecFigure spec={spec} />;
}
```

For a custom composition, put the semantic description and captions in a `Story`. Use `StoryFigure` or `Notebook` for SVG metadata and theme context, `SketchShape` for stable geometry and `Lines` where text needs line breaks. Give a drawing a unique positive seed and reserve adjacent seeds when adding arrows.

Use `Reveal` for important changes and `usePlayback` for optional timed steps. Keep the complete view available as an explicit control or default state. Provide manual steps, reduced-motion behavior and a complete `staticMode` rendering. Keep captions and source data separate from motion state.

## Apply a project theme

When the project has a Fieldnotes theme JSON, or the user asks for brand colors, write or reuse a theme file that sets `extends` and only the tokens that change: colors, fonts, `marker` for heading emphasis, `background` and `gridSize` for the paper, `strokeWidth`, `roughness`, `hatchGap` and `cornerRadius` for lines and cards, and `headingScale` or `bodyScale` when a wider font needs to fit the layout. Inspect every label after changing fonts. Run `npm exec -- fieldnotes theme <file> --json` and fix every pair it reports before rendering. Render process JSON with `--theme <file>`. In React, pass the file through `parseTheme` from `@fieldnotes/infographics/core` and give the result to the figure's `theme` prop. Keep using theme tokens in custom compositions rather than literal colors, so the figure follows the theme. [Custom theme guide](https://github.com/Tjeerd-menno/fieldnotes-technical-infographics#make-a-custom-theme)

## Use icons in a diagram

Add an optional `icon` reference such as `streamline-ultimate-color:database-1` or `lucide:database` to a process step, with an optional `tone` (`ink`, `muted`, `red`, `blue`, `green`) to color an outline icon from the theme. Prefer `lucide` outline icons with clean or sans-serif themes, and give the same tone to steps with the same meaning, or place a `DiagramIcon` beside a label in a custom SVG story. Use the actual component role in the description and label. Register other packs through `iconPacks` with trusted inline React SVG components that accept `width` and `height`. For an authored composition using the bundled icons, add `<StreamlineCredit />` so the attribution survives raster export. A theme with `iconStyle: "outline"` draws Streamline icons as Lucide twins in theme colors. [Icon authoring guide](https://github.com/Tjeerd-menno/fieldnotes-technical-infographics#illustrate-a-diagram-with-icons)

## Export and verify

Export the complete `staticMode` figure with `createGraphicBlob` from `@fieldnotes/infographics/export`, passing the SVG from your own React tree. Use an SVG for editable artwork, HTML for a standalone reading copy, or PNG for raster output. In Fieldnotes, `npm run verify` builds, tests, and batch-exports the gallery. In a consuming app, exercise the actual route that embeds the figure. Inspect text alternatives, diagram boundaries, captions, and the requested output formats.

## Present with Slidev

Use the [Slidev starter](https://github.com/Tjeerd-menno/fieldnotes-technical-infographics/tree/main/examples/slidev). Give each slide one audience takeaway and keep evidence and speaking cues in speaker notes. Embed the React figure with `ReactFigure.vue` and pass Slidev's `$clicks` as its stage. Set the slide's `clicks` to the last stage index and leave the stage unset for a complete static view. For an existing deck that only needs a static figure, use the exported SVG as a Markdown image with descriptive alt text. Exercise forward and backward click navigation, reduced-motion rendering, and the final PDF so the complete diagram survives export.

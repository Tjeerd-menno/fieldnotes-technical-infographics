# Fieldnotes — technical infographics as code

A Freehand-inspired, original design system and React component library for editorial technical illustrations. This project is a working-source starter, not a published npm package.

## Run locally

Requires Node.js 22+ and npm. From this directory:

```sh
npm install
npx playwright install chromium
npm run dev
```

Open the local URL printed by Vite. Choose Warm paper, Night ink or Blueprint, then explore the gallery or the scroll-driven narrative.

```sh
npm run build       # TypeScript checking + a single-file interactive HTML build
npm test            # Browser tests against dist (run build first)
npm run export      # All 5 illustrations × 3 themes, SVG / PNG / HTML + browser screenshots
npm run check       # Build and test
```

`dist/index.html` is intended to be a self-contained interactive gallery (Vite singlefile plugin, assets inlined); open it in a browser or host it on a static site. Individual HTML exports are **static**, not animated. SVG exports use selectable text, editable paths, semantic titles/descriptions and embedded Latin WOFF2 fonts. PNG uses a canvas at 2× logical resolution; browser screenshots are separately exported by the CLI because SVG font support in rasterizers varies. For non-Latin glyphs add appropriate font subsets. SVG editing applications may ignore embedded fonts; install Caveat and Newsreader locally if required. The source remains authoritative.

## Architecture

```text
src/
  theme.ts          semantic tokens, three palettes
  primitives.tsx    Notebook, SketchShape, Label, Lines, Heading,
                    Reveal, Arrow, Note, Panel, Footer
  stories.tsx       five original SVG compositions + story registry
  export.ts         static SVG, standalone HTML and 2x PNG
  main.tsx          gallery, theme switcher, play controls, scroll story
  styles.css        responsive editorial layout
scripts/export.mjs  Playwright batch exports
 tests/             browser validation
.agents/skills/technical-infographics/   reusable agent instructions
```

Rough.js generates seeded SVG paths directly, not raster images. D3 scales map values to pixels; chart data is explicitly hypothetical. Motion (`motion/react`) handles stage reveals, arrow drawing, chart growth, a scroll-linked progress bar and scroll-driven stage selection. Motion's reduced-motion preference disables autoplay and scroll staging, while manual steps remain available. No backend, remote APIs, or runtime CDN is needed after a successful build.

## Create a new infographic

1. Define the message, audience, evidence and a four-or-fewer-step narrative.
2. Add a `Story` to `src/stories.tsx`, with a unique ID, descriptive text, steps and a React graphic. The app supplies the `Notebook` context and stage state. Example:

```tsx
import { Arrow, Footer, Heading, Panel, Reveal, useSketch } from './primitives';
import type { Story } from './stories';

function MessageDeliveryGraphic() {
  const { theme } = useSketch();
  return <>
    <Heading kicker="06 / messaging" title="Deliver a fact." subtitle="A publisher emits a message; a consumer handles it." />
    <Reveal step={0}>
      <Panel x={80} y={220} w={260} h={120} seed={201}
        title="Publisher" lines={['OrderPlaced']} fill={theme.blueWash}/>
    </Reveal>
    <Reveal step={1}>
      <Arrow from={[345, 280]} to={[615, 280]} seed={202} label="event"/>
      <Panel x={620} y={220} w={260} h={120} seed={203}
        title="Consumer" lines={['Handle the event']} fill={theme.greenWash}/>
    </Reveal>
    <Footer>Delivery guarantees depend on the messaging infrastructure.</Footer>
  </>;
}

export const messageDelivery: Story = {
  id: 'message-delivery', number: '06', title: 'Message delivery',
  description: 'A publisher sends an event to a consumer.',
  steps: ['Publish an accepted fact.', 'A consumer handles the event.'],
  Graphic: MessageDeliveryGraphic,
};
```

Import and add `messageDelivery` to the `stories` registry. If placed in a separate file, use a type-only import of `Story` to avoid runtime circular references. Adapt the gallery tests' expected count. Use semantic theme tokens and fixed positive seeds; avoid embedding magic colours. Use SVG `viewBox` coordinates (default 960×520), with graph-paper margins. Keep labels short and add multiline text explicitly. Mobile displays wide technical diagrams with local horizontal scrolling instead of shrinking text to illegibility. Design a dedicated narrower composition if no scrolling is acceptable.

## AI agent workflow

The included skill is native Markdown; no third-party skill installation or shell scripts are needed to activate it. Copy `.agents/skills/technical-infographics` into a repository using this library, or reference it explicitly from your agent's instructions. Review the generated content and run build/test/export. The skill is inspired by the editorial workflow discussed in the conversation, not a fork of Diagram Design.

## Validation and limitations

- Source authored in an environment where the npm registry could not be resolved (EAI_AGAIN). All eight TypeScript/TSX source/config/test files passed TypeScript transpilation syntax checks; the export script passed `node --check`. Dependency installation, TypeScript semantic checks, Vite build, actual Motion animation and Playwright browser tests have **not** been executed here. No fabricated lockfile or prebuilt dist is included. Run `npm install` and commit the produced lockfile after validation; subsequent CI can use `npm ci`.
- Browser tests cover the gallery, manual and automated playback, scrolling, theme persistence, mobile overflow, reduced motion and download content. They are provided but not yet passed. Screenshot exports enable visual review; there is no approved visual regression baseline.
- Individual SVG/HTML/PNG exports represent the complete static figure, even if the viewer is midway through an animation. The interactive gallery is the animated HTML deliverable.
- Layout is intentionally authored per figure, not generated by ELK; an agent chooses the composition. There is no automatic conversion from arbitrary Mermaid or Markdown. The skill guides agents to perform that conversion with source review.
- Example content is illustrative, not regulatory or safety evidence. The chart values are fictional; no claim is made about real encoding performance.
- Inspired by the visual style of [Microsoft Research Freehand](https://microsoft.github.io/FreeHand/). No original Freehand illustrations or source code copied. Libraries retain their own licenses.

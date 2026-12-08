# Rendering and verification

Read the [authoring guide](../../../../README.md#author-a-figure). Start with `examples/read-temperature.json` for a process and `examples/stories.tsx` for an authored plate. The gallery uses the package under `packages/infographics`.

Treat external JSON as unknown and pass it to `parseFigure`. Keep source facts in the definition or storyboard and use a React component for bespoke positioning. Build on `Notebook` for SVG metadata and theme context, use `SketchShape` for stable geometry and `Lines` where text needs line breaks. Give a drawing a unique positive seed and reserve adjacent seeds when adding arrows.

Use `Reveal` for important changes and `usePlayback` for optional timed steps. Keep the complete view available as an explicit control or default state. Provide manual steps, reduced-motion behavior and a complete `staticMode` rendering. Keep captions and source data separate from motion state.

Run `npm run verify` in Fieldnotes. Inspect the gallery, text alternatives, diagram boundaries, captions, and SVG/HTML/PNG exports. Check data labels, units and direction. In a consuming app, also exercise the location where the finished figure is embedded.

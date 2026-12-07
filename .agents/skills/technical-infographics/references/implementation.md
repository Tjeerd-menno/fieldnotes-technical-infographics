# Implementation and verification

Read `src/theme.ts`, `src/primitives.tsx`, `src/stories.tsx` and `README.md`. `Notebook` owns the SVG, accessible metadata, grid and sketch context. `SketchShape` generates Rough.js paths with fixed seeds. `Label` and `Lines` render text. `Reveal` controls progressive visibility using Motion variants. `Arrow` inherits variants to draw the path. Static mode omits animation. `Panel`, `Heading`, `Note`, `Footer` compose the editorial layout. D3 scales produce chart coordinates; keep the data in a typed array.

Use a new positive seed for each shape. Never use Math.random in rendering. Ensure unique story IDs and valid accessible labels. Add a source citation or explanatory description if the underlying claim is not self-evident.

For custom Motion components always branch on staticMode and respect useReducedMotion. Use finite transitions. Keep animation state distinct from data. No motion is required to understand an export. Do not use timed animation to reveal important content that cannot be accessed manually.

Tests: run build first, then Playwright tests. Add a test for a new meaningful interaction, update gallery count and review exports under all themes. Check PNG files in a browser or viewer; embedded fonts can differ across rasterizers. Use browser screenshots as reference. Check for unexpected text overlaps and clipping manually; passing automated tests is not proof of visual quality. Record the actual commands and results.

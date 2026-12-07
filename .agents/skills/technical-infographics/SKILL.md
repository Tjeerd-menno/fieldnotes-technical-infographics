---
name: technical-infographics
description: Create editable, accessible, animated editorial technical infographics using the Fieldnotes React, SVG, Rough.js, D3 and Motion framework. Use for technical explanations, architecture, process, comparisons, timelines and charts.
---

# Technical infographics

Turn source material into a technically accurate visual story. Prefer a single idea per figure. Use the local library and preserve the source of truth.

## Workflow

1. Read the user-provided documents, identify the audience, intended conclusion, facts and uncertainty. Do not invent statistics, component relationships or guarantees. Cite the source in accompanying documentation.
2. Select a visual narrative: comparison, annotated illustration, journey, architecture, or data chart. Identify three to five meaningful steps, then compose the complete static figure first.
3. Read [style guide](references/style-guide.md) and [implementation guide](references/implementation.md). Inspect the existing theme, primitives and stories before editing.
4. Add a `Story` to the registry with a unique ID, title, descriptive text, step captions and a React graphic. Use semantic tokens, deterministic positive seeds and `Reveal` groups. Reuse primitives; create new reusable ones when necessary.
5. Add Motion only where it communicates causality, sequence, comparison or change. Preserve a complete static SVG and respect reduced motion. Do not animate decoration continuously.
6. Run `npm run build`, `npm test`, `npm run export`. Inspect the screenshots at desktop and mobile widths; check text bounding boxes, labels, contrast, clipping and data correctness. Fix issues and rerun. Do not claim validation that did not occur.
7. Deliver editable source, static SVG and PNG, and the interactive HTML gallery when appropriate. Include a short explanation of assumptions and sources. Never replace formal regulated evidence with a simplified infographic.

## Output contract

- Source in React/TypeScript with SVG paths and real text.
- Complete static figure independent of playback state.
- Themeable semantic colors and stable seeded sketches.
- Accessible title, description, equivalent captions and reduced-motion behavior.
- Exportable SVG, 2× PNG and static HTML; animated gallery build.
- No fabricated data or unsupported claims.

Visual reference: https://microsoft.github.io/FreeHand/ (inspiration only; do not copy source art).

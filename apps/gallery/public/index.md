# Fieldnotes · Technical infographics as code

Fieldnotes by Tjeerd-menno Douma is an illustrated gallery and a React and SVG toolkit for explaining technical systems. The gallery lets you choose a study, read its transcript, step through an explanation, and export the complete figure as SVG, PNG, or standalone HTML.

## Explore the gallery

- [Field studies](./#gallery) include event sourcing, cache-aside reads, and asynchronous request delivery.
- [GitHub Projections](./projections/index.html) covers workflow and CLI changes with offline replay, a code drill-down, and export guidance.
- [Scroll story](./#scroll) follows an order from its first command to the view it builds.
- [Authoring guides](./#author) cover process figures, charts, SVG compositions, motion, and export.
- [Slidev example](./slides/) shows how to embed a figure and reveal it over successive clicks.
- Read the [temperature-probe manual](./examples/slidev/temperature-probe/README.md), open its [SVG figure](./examples/slidev/temperature-probe/figure.svg), or advance through the [temperature-probe slide](./slides/temperature-probe/).

## Author a figure

Use the `technical-infographics` skill for an editable visual explanation grounded in source material. For structured input, validate it with `parseFigure` from `@fieldnotes-ti/infographics/core` and render the result with `SpecFigure`. For custom SVG compositions, use a `Story` with `StoryFigure` from `@fieldnotes-ti/infographics`. Put the full explanation in accessible text, and keep a complete static frame available for export.

- [Installation and sample agent prompt](https://raw.githubusercontent.com/Tjeerd-menno/fieldnotes-technical-infographics/main/plugins/fieldnotes/README.md)
- [Agent guide and documentation index](./llms.txt)
- [Source and authoring guide](https://github.com/Tjeerd-menno/fieldnotes-technical-infographics#author-a-figure)
- [About](./about/) · [Contact](./contact/) · [Privacy](./privacy/)

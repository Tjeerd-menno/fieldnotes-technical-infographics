# Fieldnotes

Fieldnotes is a React and SVG framework for drawing annotated figures that explain how technical systems work. The figures look like pages from a lab notebook: graph paper, pencil lines, handwritten labels. The repository has twelve worked studies, step-by-step playback, and exports that work offline.

[Open the live gallery](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/) to explore the studies, switch themes, and export a figure.

[Read the online authoring guides](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/#author) for a quickstart and how-tos on icons, animation, and export.

[Read the agent guide](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/llms.txt) for when to use Fieldnotes and which authoring entry points to start with.

[Browse sample agent prompts](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/#guide-agent-prompts) for the `technical-infographics` skill.

[Present the live Slidev deck](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/slides/) or [use the starter](examples/slidev/) to turn Fieldnotes illustrations into click-driven slides with speaker notes and export them to PDF or PowerPoint.

## Install the agent plugin

Install Fieldnotes in Claude Code, Codex, GitHub Copilot, or Google Antigravity. The `technical-infographics` skill walks the agent from the source material to a laid-out, animated, exported figure. The [plugin installation guide](plugins/fieldnotes/README.md) includes commands for each host and a sample prompt.

## Install the React library

Install the package in a React 19 application with `npm install @fieldnotes-ti/infographics`. The package includes ESM and TypeScript declarations.

| Entry point | Use |
| --- | --- |
| `@fieldnotes-ti/infographics` | React components, themes, and playback |
| `@fieldnotes-ti/infographics/core` | JSON validation and data contracts, including Node use |
| `@fieldnotes-ti/infographics/export` | Browser-only SVG serialization and export downloads |
| `@fieldnotes-ti/infographics/fonts.css` | Bundled Latin Caveat and Newsreader font faces |

## Author a figure

Start with one point the reader should understand, and a source that backs it up. Pick a layout that shows the relationship. Finish the complete figure before you animate anything, and use stage captions to say what changes.

### Plot a process or a dataset

Use `parseFigure` on JSON received from an external source. It normalizes text, validates the figure kind and IDs, and requires finite, non-negative values for bars. `SpecFigure` draws a complete figure by default and includes the step descriptions or values in its SVG text alternative.

```tsx
import { parseFigure } from '@fieldnotes-ti/infographics/core';
import { SpecFigure, themes } from '@fieldnotes-ti/infographics';
import '@fieldnotes-ti/infographics/fonts.css';

const spec = parseFigure({
  kind: 'bars',
  id: 'example-latency',
  title: 'Example latency',
  description: 'Illustrative timings for two runs.',
  unit: 'Milliseconds',
  data: [{ label: 'First run', value: 18 }, { label: 'Second run', value: 25 }]
});

export default function Report() {
  return <SpecFigure spec={spec} theme={themes.blueprint} />;
}
```

A `process` definition uses the same `id`, `title`, and `description`. Supply `steps` as objects with a `label` and a `caption`. See the [temperature-probe example](examples/read-temperature.json). For both definitions, passing `stage={0}` shows the first item, and `staticMode` renders all items.

### Use one process in a manual and a slide

The `fieldnotes` CLI validates process JSON and renders a Markdown page, an editable SVG with embedded fonts, and a one-slide Slidev deck. It writes all three files locally in Node. You only need Slidev to present or build the deck.

From the documentation repository, install the package and run the local binary against your source file. Rendering needs matching React 19 and React DOM versions, so the install command adds both for a fresh project.

```sh
npm install --save-dev @fieldnotes-ti/infographics react@19.3.1 react-dom@19.3.1
npm exec -- fieldnotes validate processes/release.json --json
npm exec -- fieldnotes render processes/release.json --out docs/figures/release --json
```

`--out` is relative to the calling directory and defaults to the process ID. The render result lists the absolute paths of `README.md`, `figure.svg`, and `slides.md` under `files`. Link the generated README from your manual and keep the SVG next to both Markdown files. Open `slides.md` in Slidev to present the steps. Rerunning the command overwrites outputs marked with the same process ID, so give each process its own directory.

With `--json`, agents receive one object on stdout. Success returns `ok: true`, the ID, and the step count. Errors return `ok: false`, a diagnostic such as `steps[1].caption must be a non-empty string`, and a nonzero exit status. Validation reads the source without creating files.

#### Review changes between two process files

```sh
npm exec -- fieldnotes diff before.json after.json
npm exec -- fieldnotes diff before.json after.json --json
```

The default Markdown summary lists changed steps for a review. JSON returns `changed` and four arrays: `added`, `removed`, `reordered`, and `edited`. Added and removed entries include the full step and its one-based position. Edits include the old and new values of each changed field. A step can appear in both `reordered` and `edited`. The comparison covers steps only. Both changed and unchanged comparisons exit zero. Invalid inputs exit nonzero and identify the file.

Give a step an optional stable string `id`, unique within its process, to track it through simultaneous renames, rewrites, and moves. For existing files, Fieldnotes matches identical content first, then an unambiguous label, then an unambiguous caption. Identical anonymous copies match in occurrence order. Unresolved pairs appear as removals and additions. A reorder means a step changed rank among the steps present in both versions, so insertions and deletions alone produce no reorder entries.

#### Review process changes in a pull request

Open the **Fieldnotes process review** workflow from the PR checks. Its run summary shows a short Markdown diff per changed process. Follow **Download the before-and-after figure previews** and open the HTML file to compare the complete figures side by side, including offline. Each comparison also includes the full Markdown diff.

The check reads Git blobs at the PR merge base and head. It discovers changed JSON files with `"kind": "process"` on either side, handles Git-detected renames, and shows the available figure for an addition or deletion. Use the `.process.json` suffix to identify a new process even when its JSON is malformed. Invalid proposed processes fail the check and include the available preview and diagnostic. Unrelated JSON files are skipped. The workflow uses read-only repository permissions for same-repository and fork PRs.

For another documentation repository, copy [the PR workflow](.github/workflows/process-review.yml) and replace its final `uses: ./` with `uses: Tjeerd-menno/fieldnotes-technical-infographics@<commit-sha>`, using a commit that includes [the review action](action.yml). Keep the full-history checkout. The action builds its own renderer and reads the documentation repository as data.

#### Replay a workflow change from Git history

The [GitHub Projections page](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/projections/) brings together the Azure workflow comparison, both CLI comparisons, and the guide to replay and export. After a local build, open `dist/projections/index.html` to use the page offline.

On the Projections page, select **Azure joins the deployment workflow** and press **Play story**. The first step shows the existing GitHub Pages path. The second draws the added Azure job and its dependency on verification. **SVG ↓** downloads the complete comparison from either step.

The gallery study reads a [captured comparison](examples/fieldnotes-deploy.comparison.json). The [custom Projections renderer](.github/projections/fieldnotes-deploy/renderer) renders the same workflow directly from the selected revisions. It uses GitHub Next Projections 0.4.0 and reads jobs, triggers, and declared dependencies from the [projection definition](.github/projections/fieldnotes-deploy.json). Use the viewer's **Animated** mode to replay any comparison of the workflow, or **Diff** to read the complete change.

```sh
projections view --before '6c81f73^' --after 6c81f73 -p fieldnotes-deploy --mode animated --trust --open
```

For one-click downloads in the live viewer, start Projections without `--open`. In a second terminal, run `npm run view:projections -- '<URL printed by Projections>'` and open the new local URL. Click **Export SVG** in the viewer toolbar. It downloads the complete, editable SVG with embedded fonts, even if playback is at the Before step. The Fieldnotes launcher adds the toolbar action to the Projections 0.4.0 viewer and leaves the renderer sandbox in place.

In the stock viewer and offline comparison, **Export SVG** selects the SVG source. To write an offline comparison to a file directly, use the Fieldnotes script with Playwright Chromium.

```sh
projections compare '6c81f73^..6c81f73' -p fieldnotes-deploy --definition-revision working-tree --trust --html comparison.html
npm run export:projections-svg -- comparison.html workflow-change.svg
```

To rebuild the renderer after editing it, install the root dependencies, then run the following. The generated `dist/` belongs with the sources because Projections loads the bundle from the selected definition revision.

```sh
npm ci --prefix .github/projections/fieldnotes-deploy/renderer --allow-remote=root
npm run build --prefix .github/projections/fieldnotes-deploy/renderer
```

Run `npm run test:projections` to exercise the renderer against three historical comparisons in Chromium. It uses `projections` on `PATH`, or the executable in `FIELDNOTES_PROJECTIONS_CLI`. Set `FIELDNOTES_PROJECTIONS_VIEWER_URL` to the live Fieldnotes launcher URL for the Azure comparison to also test the toolbar download.

#### Replay changes to the CLI module graph

On the **GitHub Projections** page, choose **The first process CLI** or **Custom themes in the CLI**. Use **Play story** to replay the change or **SVG ↓** to download the complete graph from either step.

Choose **Inspect the CLI theme patch** to scroll from the full module graph to the added import and the exact Git diff for the two files it connects. The step buttons jump to each chapter. **Export SVG** downloads all three views in one figure using the selected theme.

The [CLI imports projection](.github/projections/fieldnotes-cli-imports.json) uses the same Fieldnotes renderer as the deployment study. Each arrow points from a CLI module to the local module it imports. The saved comparisons show the introduction of the process CLI and the later addition of custom theme handling. The graph tracks relative imports and re-exports with literal paths between `.mjs` files in `bin/`, including literal `import()` calls. Changes inside a function only appear when they change those imports. The Fieldnotes launcher adds the same **Export SVG** action to these comparisons.

```sh
projections view --choice bookmark:cli-custom-themes --projection fieldnotes-cli-imports --mode animated --trust --open
projections view --choice bookmark:cli-introduction --projection fieldnotes-cli-imports --mode animated --trust --open
```

#### Try the temperature probe

The [Markdown manual](examples/slidev/temperature-probe/README.md) shows the whole figure and an ordered transcript. The [Slidev slide](examples/slidev/temperature-probe/slides.md) opens on the first step. Advance or rewind with the arrow keys. Both use the same SVG with embedded fonts. To reuse the manual in another documentation repository, copy `README.md` and `figure.svg` together. To present it in another Slidev project, copy `slides.md` and `figure.svg` together.

### Compose a custom illustration

Draw architecture, comparisons, timelines and other one-off layouts by hand in SVG, with seeded sketch components so the pencil lines come out the same on every render. Keep the semantic information in a `Story` and the visual composition in a React component.

```tsx
import { Arrow, Heading, Label, Reveal, StoryFigure, type Story } from '@fieldnotes-ti/infographics';
import '@fieldnotes-ti/infographics/fonts.css';

function Delivery() {
  return <>
    <Heading kicker="Messaging" title="Deliver a fact." markerWidth={223} />
    <Label x={60} y={230} hand size={35}>Publisher</Label>
    <Reveal step={1}>
      <Arrow from={[212, 219]} to={[597, 219]} seed={21} label="OrderPlaced" />
      <Label x={622} y={230} hand size={35}>Consumer</Label>
    </Reveal>
  </>;
}

const delivery = {
  id: 'event-delivery',
  title: 'Event delivery',
  description: 'A publisher sends an OrderPlaced event to a consumer.',
  steps: ['The publisher emits OrderPlaced.', 'The consumer receives the event.'],
  height: 310,
  Graphic: Delivery
} satisfies Story;

export default function DeliveryFigure() {
  return <StoryFigure story={delivery} />;
}
```

`Notebook` supplies the viewBox, paper grid, theme, accessible name and description. `SketchShape`, `Marker`, `Label`, `Lines`, and `Arrow` compose the plate. `BarPlot` can place a zero-based chart inside a larger authored figure. Use `usePlayback` for controlled playback and `stageAtProgress` to map scrolling to stages. Both structured and custom figures support static rendering. The [worked studies](examples/stories.tsx) show complete compositions.

For a side-by-side comparison, align equivalent actors, give the components recognizable silhouettes, and draw the return paths separately so readers can see when each system acknowledges and completes a request. [Illustrated request-delivery example](examples/request-delivery.tsx) · [Asynchronous request-reply pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply)

Use Caveat for handwriting and Newsreader for prose. `themes` provides Warm paper, Night ink and Blueprint. Shared `typographySizes` and `drawing` tokens cover text sizes, geometry, grid, strokes and hatching. Keep a plain-text transcript or data table near figures whose evidence needs more detail than the SVG description.

### Make a custom theme

A custom theme starts from a built-in theme and overrides its colors, fonts, paper pattern, or line style. Save it as JSON so the CLI, a React app, and an agent can share it. The gallery offers three examples next to the built-in themes: [Dusk](examples/themes/dusk.json) recolors Night ink on dotted paper, [Drafting](examples/themes/drafting.json) draws Blueprint with clean, straight lines on ruled paper, and [Circuit](examples/themes/circuit.json) sets crisp lines, rounded cards and sans-serif type on near-black dotted paper.

```json
{
  "extends": "night",
  "paper": "#1c1f2e",
  "surface": "#242838",
  "red": "#ffa48f",
  "background": "dots",
  "roughness": 0.4
}
```

| Tokens | Role |
| --- | --- |
| `paper`, `surface` | Page background and the fill of cards and boxes |
| `ink`, `muted` | Primary text and lines, then captions and metadata |
| `grid`, `rule` | Graph-paper lines and divider rules |
| `red`, `blue`, `green` | Accents for annotations, routes, and data series |
| `highlight`, `wash`, `blueWash`, `redWash`, `greenWash` | The heading marker and tinted fills behind text |
| `heading`, `body`, `ui`, `mono` | Font stacks for handwriting, prose, controls, and metadata |
| `marker` | Heading emphasis: `highlight` (the default highlighter stroke behind the text), `underline` (a thin line in the `highlight` color), or `none` |
| `iconStyle` | `color` (default) keeps the full-color Streamline art. `outline` draws each bundled Streamline icon as its Lucide twin in a theme color and drops the Streamline credit |
| `background`, `gridSize` | Paper pattern (`grid`, `dots`, `ruled`, or `plain`) and its spacing, 8 to 64 |
| `strokeWidth`, `roughness`, `hatchGap` | Line weight (0.5 to 4), pencil wobble (0 for ruler-straight lines, up to 3), and hatch spacing (3 to 24) |
| `cornerRadius` | Rounded corners on sketched rectangles such as cards, 0 to 32 |
| `headingScale`, `bodyScale` | Text size multipliers from 0.5 to 1.5, for fonts wider or narrower than Caveat and Newsreader |

`extends` is `paper`, `night`, or `blueprint` and defaults to `paper`. Colors are `#rgb` or `#rrggbb` hex values. Unknown keys fail validation, so a typo such as `mutd` doesn't silently fall back to the base.

Line style applies to every sketched mark. A shape drawn with its own `strokeWidth` or `roughness` scales by the same ratio as the theme default, so `"roughness": 0` straightens a figure's hand-drawn emphasis too. Figure geometry stays the same in every theme. Layout leaves room for Caveat and Newsreader, so when you switch to a wider font, lower `headingScale` or `bodyScale` until labels fit. Circuit uses 0.74 and 0.9 for a system sans-serif. Exports embed only those two fonts, so another font renders only where it's installed.

Icons follow the theme through `currentColor`. The bundled `lucide` outline icons and any custom pack drawn that way take the theme's `ink`, a process step's `tone`, or the `color` you pass. The bundled Streamline icons are full-color artwork. A theme with `"iconStyle": "outline"`, like Circuit, draws them as Lucide twins instead: a blue monitor and database, a green document, and a red bell, unless you pass a `color`. Icon packs are React components, so you register them with `iconPacks` in code rather than in theme JSON.

Check a theme before you use it. `fieldnotes theme` validates the file and measures every text color against the backgrounds Fieldnotes draws it on, including `highlight` when the marker sits behind text. It exits nonzero when a pair falls below the WCAG AA ratio of 4.5:1.

```sh
npm exec -- fieldnotes theme brand.json
npm exec -- fieldnotes render processes/release.json --theme brand.json --out docs/figures/release
```

`render --theme` accepts a built-in name or a path ending in `.json`. It still renders a theme with low contrast, but lists each failing pair as a warning, or under `warnings` with `--json`.

In React, pass the JSON to `parseTheme` and give the result to any figure. `checkThemeContrast` returns the same pairs the CLI checks.

```tsx
import { checkThemeContrast, parseTheme, type FigureSpec } from '@fieldnotes-ti/infographics/core';
import { SpecFigure } from '@fieldnotes-ti/infographics';
import brand from './brand.json';

const theme = parseTheme(brand);
const lowContrast = checkThemeContrast(theme).filter(check => !check.ok);

export function BrandFigure({ spec }: { spec: FigureSpec }) {
  return <SpecFigure spec={spec} theme={theme} />;
}
```

### Illustrate a diagram with icons

Set a process step's optional `icon` to `pack:name`, or place a `DiagramIcon` next to a label in a `Notebook` or `StoryFigure`. Fieldnotes bundles two packs:

- `streamline-ultimate-color` has full-color artwork for `desktop-computer-pc`, `notes-paper-text`, `alarm-bell-ring`, and `database-1`.
- `lucide` has 59 outline icons from [Lucide](https://lucide.dev) that draw in the theme's colors: `activity`, `bell-ring`, `bot`, `box`, `calendar`, `check`, `circle-check`, `circle-x`, `clock`, `cloud`, `code`, `cog`, `cpu`, `database`, `eye`, `file-text`, `flag`, `folder`, `gauge`, `git-branch`, `git-commit-horizontal`, `git-merge`, `git-pull-request`, `globe`, `hard-drive`, `inbox`, `key-round`, `laptop`, `layers`, `link`, `list-checks`, `lock`, `mail`, `message-square`, `monitor`, `network`, `package`, `plug`, `refresh-cw`, `repeat`, `rocket`, `rotate-ccw`, `search`, `send`, `server`, `settings`, `shield-check`, `smartphone`, `sparkles`, `terminal`, `thermometer`, `timer`, `triangle-exclamation-point`, `user`, `users`, `webhook`, `wifi`, `workflow`, `zap`.

Give a process step a `tone` of `ink`, `muted`, `red`, `blue`, or `green` to color its icon from the theme. The [ship-a-change example](examples/ship-a-change.json) uses Lucide icons with green checks, blue review and merge, and a red deploy. For another Lucide icon, copy its node from the `lucide` package into your own `iconPacks` entry.

```tsx
import { DiagramIcon, Label, Notebook, type IconPacks } from '@fieldnotes-ti/infographics';

function Probe({ width, height }: { width: number; height: number }) {
  return <svg viewBox="0 0 24 24" width={width} height={height} fill="none"
    stroke="currentColor" strokeWidth={2}>
    <path d="M4 13h4l3-7 4 12 3-5h2" />
  </svg>;
}

const iconPacks = { lab: { probe: Probe } } satisfies IconPacks;

export function ProbeFigure() {
  return <Notebook title="Probe" description="A probe measures the signal.">
    <DiagramIcon icon="lab:probe" x={44} y={65} size={56} iconPacks={iconPacks} />
    <Label x={112} y={102}>Signal probe</Label>
  </Notebook>;
}
```

Pass the same `iconPacks` to `<SpecFigure spec={spec} iconPacks={iconPacks} />` to resolve IDs such as `lab:probe` in JSON. A process step with an unavailable icon keeps its numbered marker. A standalone `DiagramIcon` accepts an optional `fallback`. Coordinates set the upper-left corner and `size` sets the square viewport. A pack can use any trusted React component that renders inline SVG and forwards `width` and `height`. Use inline vector geometry for offline exports, and use `currentColor` to inherit the theme ink or the `color` prop. Built-in IDs are reserved, and you can register additional IDs in any namespace.

Keep the meaning in the figure description and adjacent labels. `DiagramIcon` is decorative to assistive technology. Streamline artwork retains its original shapes and colors in the JSX conversion. Structured figures add a visible credit automatically, and SVG exports carry the source and license in the icon metadata. In a custom composition that uses the bundled pack, include `<StreamlineCredit />` so the credit stays visible in PNG. It draws nothing when the theme swaps in outline icons. Carry forward attribution for any packs you add. [Worked mixed-pack example](examples/observation-alert.tsx) · [Streamline source via Iconify](https://github.com/iconify/icon-sets/blob/master/json/streamline-ultimate-color.json) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Export a figure

For an export, render a separate complete `StoryFigure` or `SpecFigure` with `staticMode` and pass its trusted SVG element to `createGraphicBlob(svg, title, format)` or `exportGraphic(svg, id, title, format)`. The exporter expects SVG that Fieldnotes rendered in your own React tree. Run untrusted content through `parseFigure` first, as data.

- **SVG** keeps selectable text, editable geometry, embedded Latin fonts and an accessible name and description.
- **PNG** rasterizes the SVG at twice its logical size using the browser.
- **HTML** puts one complete static figure in a standalone document. This export has no playback. For playback and scroll stories, ship the full gallery build.

A standalone SVG editor may swap in its own local fonts. The bundled fonts cover Latin only, so install fonts with the glyphs you need for other scripts. Check the output at the size people will see it. For wider technical plates, give the interactive SVG a labeled, keyboard-focusable horizontal scroll region.

## Development

See the [development and maintenance guide](DEVELOPMENT.md) for working on this repository.

## Credits

The graph paper, sparse annotation and step-by-step narrative borrow from [Microsoft Research Freehand](https://microsoft.github.io/FreeHand/). The habit of choosing a composition first and shipping standalone SVG comes from [Diagram Design](https://github.com/cathrynlavery/diagram-design).

## License

The original Fieldnotes code, documentation, and examples are available under the [MIT License](LICENSE). Third-party material is covered by its own terms. The Streamline Ultimate Color icons use CC BY 4.0, Lucide icons use ISC with MIT terms for Feather-derived icons, and the Caveat and Newsreader fonts use SIL OFL 1.1. [Streamline](https://icon-sets.iconify.design/streamline-ultimate-color/) · [Lucide](https://github.com/lucide-icons/lucide/blob/main/LICENSE) · [SIL Open Font License](https://openfontlicense.org/)

The library and gallery builds include third-party notices. Figure SVG and HTML exports include the bundled font license terms in their SVG metadata.

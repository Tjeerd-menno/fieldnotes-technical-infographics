import { cliThemeDrillDownId } from './CliThemeDrillDown';

const project = 'https://github.com/githubnext/projections';
const release = `${project}/releases/tag/v0.4.0`;
const source = 'https://github.com/Tjeerd-menno/fieldnotes-technical-infographics';
const agentPrompts = [
  {
    title: 'Review a workflow change',
    request: 'In the Fieldnotes checkout, use the fieldnotes-deploy projection to compare 6c81f73 with its parent. Replay the added Azure deploy job, cite the workflow lines that declare its dependency and trigger, and export the complete comparison as an SVG.'
  },
  {
    title: 'Trace a code change from graph to diff',
    request: 'In the Fieldnotes checkout, open the cli-custom-themes bookmark. Start with the full import graph, isolate fieldnotes.mjs importing theme-input.mjs, then cite the exact Git diff for those files. Check that the exported SVG includes the graph, the focused import, and the patch.'
  },
  {
    title: 'Build a projection for another repository',
    request: `In this repository, follow ${project}/blob/main/SETUP.md to set up Projections. Compare <base revision> with <head revision> for <one workflow, module, or API>. Show a preview with source references. Use the Fieldnotes technical-infographics skill to produce an editable SVG and a short transcript. Report what you verified against the source diff and which checks you could run.`
  }
];

export function ProjectionsIntro() {
  return (
    <header className="projections-intro" aria-labelledby="projections-title">
      <div>
        <h1 id="projections-title">GitHub Projections</h1>
        <p>Projections is a GitHub Next prototype that extracts a model of a codebase at each Git revision and compares those models. Fieldnotes uses the comparisons to replay changes to deployment workflows and module imports.</p>
        <a className="projections-source" href={project}>GitHub Next Projections project</a>
      </div>
      <nav className="projections-jumps" aria-label="On this page">
        <a href="#comparisons">Replay saved comparisons</a>
        <a href={`#${cliThemeDrillDownId}`}>Inspect the CLI theme patch</a>
        <a href="#projections-guide">Run Projections locally</a>
        <a href="#projections-agent-guide">Use Projections with a coding agent</a>
      </nav>
    </header>
  );
}

export function ProjectionsGuide() {
  return (
    <section className="projections-guide guide-articles" id="projections-guide" aria-labelledby="projections-guide-title">
      <div className="section-head">
        <h2 id="projections-guide-title">Projections guide</h2>
      </div>
      <article>
        <h3>Read the graph</h3>
        <p>The saved comparisons work offline in Fieldnotes. Select a study and use <strong>Play story</strong> or the step buttons. Open <strong>Read the figure</strong> for the transcript and a link to the two revisions on GitHub.</p>
        <ul>
          <li>In the deployment workflow, follow the edges from verification to the jobs that depend on it. The comparison shows workflow declarations.</li>
          <li>In the CLI graphs, arrows point from a module to the local module it imports. The projection tracks literal relative imports and re-exports between <code>.mjs</code> files in <code>bin/</code>. Use the theme drill-down for the patch behind the added import.</li>
        </ul>
        <p><strong>SVG ↓</strong> saves the complete comparison from any step. In the drill-down, <strong>Export SVG</strong> also includes the focused dependency and the two-file patch.</p>
      </article>
      <article>
        <h3>Replay in the Projections viewer</h3>
        <p>Install <a href={release}>GitHub Next Projections 0.4.0</a>. From the Fieldnotes repository root, build the shared renderer once.</p>
        <pre tabIndex={0} aria-label="Build the Fieldnotes Projections renderer"><code>{'npm ci --prefix .github/projections/fieldnotes-deploy/renderer --allow-remote=root\nnpm run build --prefix .github/projections/fieldnotes-deploy/renderer'}</code></pre>
        <p>Run one of these commands to compare the saved revisions. <code>--trust</code> authorizes the project’s renderer and extractor for this checkout.</p>
        <dl className="projection-commands">
          <dt>Azure deployment</dt>
          <dd><pre tabIndex={0} aria-label="Replay the Azure deployment comparison"><code>{"projections view --before '6c81f73^' --after 6c81f73 -p fieldnotes-deploy --mode animated --trust"}</code></pre></dd>
          <dt>First process CLI</dt>
          <dd><pre tabIndex={0} aria-label="Replay the first process CLI comparison"><code>projections view --choice bookmark:cli-introduction -p fieldnotes-cli-imports --mode animated --trust</code></pre></dd>
          <dt>Custom CLI themes</dt>
          <dd><pre tabIndex={0} aria-label="Replay the custom CLI themes comparison"><code>projections view --choice bookmark:cli-custom-themes -p fieldnotes-cli-imports --mode animated --trust</code></pre></dd>
        </dl>
        <p>Open the local URL printed by Projections to browse the comparison. For other commits, pass the revisions with <code>--before</code> and <code>--after</code> and choose the matching projection with <code>-p</code>.</p>
      </article>
      <article>
        <h3>Download from the live viewer</h3>
        <p>Leave Projections running. In a second terminal, pass its printed URL to the Fieldnotes launcher.</p>
        <pre tabIndex={0} aria-label="Open the Fieldnotes export launcher"><code>{"npm run view:projections -- '<URL printed by Projections>'"}</code></pre>
        <p>Open the launcher’s local URL and click <strong>Export SVG</strong> in the toolbar. The launcher handles the download while the renderer stays sandboxed.</p>
        <p><a href={`${source}#replay-a-workflow-change-from-git-history`}>Fieldnotes renderer and command-line export details</a></p>
      </article>
      <article id="projections-agent-guide" aria-labelledby="projections-agent-title">
        <h3 id="projections-agent-title">Use Projections with a coding agent</h3>
        <p>Start the agent in the repository checkout. Give it two Git revisions, one question the graph should answer, and the output you need. Ask it to check the figure against the source diff and report any gaps.</p>
        <p>Paste a sample prompt and replace the example inputs as needed. For a custom Fieldnotes figure, <a href={`${source}/tree/main/plugins/fieldnotes#readme`}>install the Fieldnotes plugin</a> so the agent can use its <code>technical-infographics</code> skill.</p>
        {agentPrompts.map(({ title, request }) => (
          <section key={title} className="agent-prompt">
            <h4>{title}</h4>
            <blockquote>{request}</blockquote>
          </section>
        ))}
      </article>
    </section>
  );
}

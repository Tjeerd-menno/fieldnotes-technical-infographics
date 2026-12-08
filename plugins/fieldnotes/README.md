# Fieldnotes plugin

Use Fieldnotes to turn documentation, research, system designs or structured data into an editable, annotated diagram or staged visual explanation. The plugin installs the `technical-infographics` skill and its authoring guides. It contains documentation and examples. Figure rendering runs in the project where you use Fieldnotes.

## Claude

In Claude Code, register the repository marketplace and install the plugin.

```sh
claude plugin marketplace add Tjeerd-menno/fieldnotes-technical-infographics
claude plugin install fieldnotes@fieldnotes-plugins
```

Open a new session and invoke `/fieldnotes:technical-infographics`, or ask for Fieldnotes by name. To try the downloaded ZIP for one session, run `claude --plugin-dir /path/to/fieldnotes-plugin.zip`. In Claude Desktop or Cowork, upload the ZIP under **Customize → Plugins** if the upload option is available. [Claude Code plugin commands](https://code.claude.com/docs/en/plugins/cli-reference) · [Claude app plugins](https://support.claude.com/en/articles/13837440-use-plugins-in-claude)

## Codex

```sh
codex plugin marketplace add Tjeerd-menno/fieldnotes-technical-infographics
codex plugin add fieldnotes@fieldnotes-plugins
```

In the desktop app, open the repository as a project and install **Fieldnotes** from its marketplace in the Plugins directory. Start a new chat and ask for the `technical-infographics` skill. [Codex plugin documentation](https://developers.openai.com/codex/plugins)

## GitHub Copilot

```sh
copilot plugin marketplace add Tjeerd-menno/fieldnotes-technical-infographics
copilot plugin install fieldnotes@fieldnotes-plugins
```

In VS Code, use **Chat: Plugins**, add the same GitHub repository as a marketplace, and install **Fieldnotes**. VS Code can also discover plugins installed through Copilot CLI. Ask for the `technical-infographics` skill in a Copilot agent session. [Copilot CLI plugin installation](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-finding-installing) · [VS Code agent plugins](https://code.visualstudio.com/docs/agent-customization/agent-plugins)

## Install from a checkout

Check out the desired revision and pass its absolute path to the host's `plugin marketplace add` command in place of the GitHub repository above. Install the same plugin ID. This also lets you try changes on a branch before they reach the default branch.

## Author a figure

Try: “Use the technical-infographics skill to turn `docs/architecture.md` into an annotated Fieldnotes figure with three stages, a text alternative, and an editable SVG.”

[Browse sample prompts](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/#guide-agent-prompts) for diagrams, animated walkthroughs, data figures, and revisions.

Use the Fieldnotes library already in your project or download the library tarball from the [latest Fieldnotes release](https://github.com/Tjeerd-menno/fieldnotes-technical-infographics/releases/latest). To build your own tarball, run `npm ci` and `npm pack` in a Fieldnotes clone. Then run `npm install /path/to/fieldnotes-infographics-0.4.0.tgz` in your React project, using the filename you downloaded or built. [Framework authoring guide](https://github.com/Tjeerd-menno/fieldnotes-technical-infographics#author-a-figure)

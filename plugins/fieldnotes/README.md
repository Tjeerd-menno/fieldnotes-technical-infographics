# Fieldnotes plugin

Fieldnotes turns documentation, research, system designs or structured data into an editable, annotated diagram, or one that reveals itself step by step. The plugin installs the `technical-infographics` skill, its authoring guides and examples. It doesn't render anything itself. Rendering happens in the project where you use Fieldnotes.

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

### Windows MXC workaround

If Codex CLI reports `registered Core process has no package identity`, launch it from your project in PowerShell with the Microsoft Execution Containers (MXC) backend. That picks MXC for the new session and keeps the `workspace-write` sandbox on. MXC requires a compatible Windows 11 build and permission under the device's managed policy. [OpenAI's MXC compatibility guide](https://learn.chatgpt.com/docs/windows/windows-sandbox#mxc-compatibility)

```powershell
codex -c windows.sandbox=mxc --sandbox workspace-write
```

For usage examples, see the [Windows MXC guide](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/#guide-windows-mxc).

## GitHub Copilot

```sh
copilot plugin marketplace add Tjeerd-menno/fieldnotes-technical-infographics
copilot plugin install fieldnotes@fieldnotes-plugins
```

In VS Code, use **Chat: Plugins**, add the same GitHub repository as a marketplace, and install **Fieldnotes**. VS Code can also discover plugins installed through Copilot CLI. Ask for the `technical-infographics` skill in a Copilot agent session. [Copilot CLI plugin installation](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-finding-installing) · [VS Code agent plugins](https://code.visualstudio.com/docs/agent-customization/agent-plugins)

## Google Antigravity

With the Antigravity CLI installed, clone the Fieldnotes repository and install the plugin directory.

```sh
git clone https://github.com/Tjeerd-menno/fieldnotes-technical-infographics.git
cd fieldnotes-technical-infographics
agy plugin install ./plugins/fieldnotes
```

Start `agy` in the project where you want to author a figure and ask for the `technical-infographics` skill. Run `agy plugin list` to check the installation.

For a workspace-only install in the Antigravity App or IDE, copy the `plugins/fieldnotes` directory to `.agents/plugins/fieldnotes` in your project. [Antigravity plugin documentation](https://antigravity.google/docs/plugins/)

## Install from a checkout

In Claude Code, Codex, or GitHub Copilot, pass the absolute checkout path to the host's `plugin marketplace add` command, then install the same plugin ID. In Antigravity, run `agy plugin install ./plugins/fieldnotes` from the checkout root.

## Author a figure

Try: "Use the technical-infographics skill to turn `docs/architecture.md` into an annotated Fieldnotes figure with three stages, a text alternative, and an editable SVG."

[Browse sample prompts](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/#guide-agent-prompts) for diagrams, animated walkthroughs, data figures, and revisions.

Use the Fieldnotes library already in your project or run `npm install @fieldnotes-ti/infographics` in your React 19 project. To build a local tarball, run `npm ci` and `npm pack` in a Fieldnotes clone, then install the tarball in your React project. [Framework authoring guide](https://github.com/Tjeerd-menno/fieldnotes-technical-infographics#author-a-figure)

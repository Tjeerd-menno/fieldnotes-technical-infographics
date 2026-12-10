# Fieldnotes development and maintenance

Build, test, deploy, and release the Fieldnotes repository from this checkout. See the [README](README.md) for installing and using Fieldnotes.

## Develop locally

Use Node.js 22.12 or later, 24, or 26.

```sh
npm ci
npx playwright install chromium
npm run dev
```

`npm run build` builds the library in `lib/` and the gallery in `dist/`. Open `dist/index.html` in a browser to use the gallery offline. Run `npm run check` for the library and gallery checks. For release verification, [verify both deployment builds](#verify-both-deployment-builds).

To try a library build in another React 19 project, run `npm ci` and `npm pack` in this checkout, then install the resulting tarball in the React project.

To test a plugin branch in an agent host, [install the plugin from your checkout](plugins/fieldnotes/README.md#install-from-a-checkout).

Run `agy plugin validate ./plugins/fieldnotes` to check the Antigravity manifest and its bundled skill. Antigravity reports that its dedicated manifest takes precedence over the shared root manifest. [Antigravity plugin validation](https://antigravity.google/docs/build-plugins/#validate-and-test-locally-agy-plugin-validate)

## Repository layout

```text
packages/infographics/   Semantic input, layout, React rendering, themes, playback, export
examples/               Authored gallery studies and source data
apps/gallery/           Demonstration gallery and authoring quickstart
tests/                  Vitest and offline Playwright coverage
scripts/export.mjs      Batch figure exports and reference screenshots
plugins/fieldnotes/     Shared authoring skill and host manifests
```

Components and tokens ship in one npm package, so they can't drift apart. The gallery imports the same sources as the package build. The structured renderer only handles linear processes and zero-based bars. Anything else is a custom composition.

## Verify both deployment builds

Run the same `npm run verify` command locally and in CI. Use Node.js 22.22 or later on the 22 line to match the managed Azure API runtime.

```sh
npm ci
npm ci --prefix examples/slidev
npx playwright install chromium
npm run verify
```

Verification builds both site variants, exercises their decks and published probe examples, runs the gallery, unit, CLI, and process-review suites, and batch-exports the gallery. The resulting site directories are `dist/` for Pages and `dist-azure/` with `dist-azure-api/` for Azure. Gallery exports go to `exports/<theme>/`.

### Reproduce a process review

To reproduce a review locally, build the library and pass two fetched Git refs and a new output directory under an existing parent.

```sh
npm run build:library
npm run review:processes -- origin/main HEAD fieldnotes-review
```

### Regenerate the temperature probe

Edit [the probe JSON](examples/read-temperature.json) and run the following from the repository root after [setting up the checkout](#develop-locally).

```sh
npm run example:probe
npm ci --prefix examples/slidev
npm --prefix examples/slidev run dev -- temperature-probe/slides.md
```

After editing a caption, rerun `npm run example:probe` and review `git diff -- examples/read-temperature.json examples/slidev/temperature-probe/README.md`. Each step occupies one line. Run `npm run test:probe` to regenerate the checked-in outputs, change a caption in a temporary project, and exercise the revised built slide in Chromium. The test compares the checked-in copies and leaves them intact.

## Deploy and operate the gallery

### Serve Markdown via HTTP

Both sites publish the gallery, agent guide, sitemap, trust pages, and Slidev examples.

| Host | Fieldnotes base path | Expected Markdown behavior |
| --- | --- | --- |
| [GitHub Pages](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/) | `/fieldnotes-technical-infographics/` | The homepage and missing pages serve HTML. `index.md` and `404.md` are available as direct files. |
| [Azure Static Web Apps](https://fieldnotes.tjeerdmenno.net/) | `/` | The homepage and missing pages honor `Accept` and send `Vary: Accept`. A missing URL returns HTTP 404 in either format. |

Run `npm ci`, `npm run build`, and `npm run serve` to serve the built gallery and exercise the negotiated responses. With the default project URL, verify from another terminal.

```sh
curl -sS -L -i -H 'Accept: text/markdown' http://127.0.0.1:4174/fieldnotes-technical-infographics/
curl -sS -L -i -H 'Accept: text/html' http://127.0.0.1:4174/fieldnotes-technical-infographics/
curl -sS -L -i -H 'Accept: text/markdown' http://127.0.0.1:4174/fieldnotes-technical-infographics/missing-page
```

The requests should return Markdown with HTTP 200, HTML with HTTP 200, and Markdown with HTTP 404, respectively. All three send `Vary: Accept`. The 404 body links to `llms.txt`.

For a deployment on a host that runs Node, set `FIELDNOTES_SITE_URL` to the final public URL, including its trailing slash, for both build and runtime. A URL ending at the hostname serves Fieldnotes at the origin root. The server defaults to `127.0.0.1:4174` and accepts `HOST` and `PORT`. If you deploy the Slidev example on the same host, build it into `dist/slides` with the public gallery path followed by `slides/` as its base. Review the privacy page for the chosen host and retest the public URL through its HTTPS proxy.

### Azure Static Web Apps

The [verification workflow](.github/workflows/verify.yml) builds and tests both variants on pull requests and pushes. On a successful `main` run, each production job deploys its artifact from that run and exercises the live probe manual, SVG, and slide. The Azure job uses `AZURE_STATIC_WEB_APPS_API_TOKEN` from the `azure-static-web-apps` GitHub environment and also checks live HTML and Markdown negotiation for the homepage and missing URLs.

For a manual Azure deployment, run the [shared verification command](#verify-both-deployment-builds) with Node.js 22. It prepares the gallery, both decks, the probe manual and SVG, and the managed API in `dist-azure/` and `dist-azure-api/`. Supply the Azure deployment token through `SWA_CLI_DEPLOYMENT_TOKEN` and upload those directories.

```sh
npx --yes --package @azure/static-web-apps-cli@2.1.0 swa deploy ./dist-azure --api-location ./dist-azure-api --api-language node --api-version 22 --env production
```

Azure routes the homepage and unmatched paths to the managed functions. After the upload, run `node scripts/verify-azure-deployment.mjs` to compare the live responses with the built files. Set `FIELDNOTES_PROBE_LIVE_URL` to the public site URL, including its trailing slash, and run `npm run test:published-probe` to exercise the manual, SVG, and slide. The same probe command works with the GitHub Pages project URL.

### Check a release or search audit

Use authenticated `gh pr checks` or `gh run view` for workflow status and `gh run download` for the verified site artifacts. For the standalone PR preview, take the artifact ID from the workflow summary link and save the raw HTML response from `gh api 'repos/{owner}/{repo}/actions/artifacts/ARTIFACT_ID/zip'`.

Use the Azure URL for Ora's homepage and 404 audit. Confirm that the report's checked URLs use `fieldnotes.tjeerdmenno.net`. Ora can display the GitHub Pages project path in the report title while probing the separate owner homepage at `tjeerd-menno.github.io`.

For an indexing check, open the [verified Azure property in Search Console](https://search.google.com/search-console?resource_id=https%3A%2F%2Ffieldnotes.tjeerdmenno.net%2F) in the signed-in browser. Check `sitemap.xml` under Sitemaps and inspect the exact Azure homepage URL in URL Inspection. Record sitemap acceptance, any indexing request, and the reported indexing status separately.

Keep Playwright CLI snapshots in `.playwright-cli/` and test traces in `test-results/`. Both directories are ignored. When inspecting a hosted page, capture the control or receipt needed to verify the result.

## Release Fieldnotes

The [verification workflow](.github/workflows/verify.yml) uploads the plugin ZIP and the React library tarball as build artifacts.

Set the release version in all four [plugin manifests](plugins/fieldnotes/). The Slidev starter ZIP must include and install a local copy of the same library tarball attached to the GitHub release.

### Verify a release on Windows MXC

Upload the plugin ZIP, React library tarball, and Slidev starter ZIP to the GitHub draft release. On a compatible Windows 11 host, sign in with `gh auth login` and `codex login` and use PowerShell 7, a current Codex CLI, and Node.js 24 LTS. Run from this checkout, substituting the candidate tag.

```powershell
pwsh -NoProfile -File ./scripts/verify-release-windows.ps1 -ReleaseTag v0.4.1
```

The script downloads the three release assets, prints their SHA-256 hashes, and exposes the packaged skill in a fresh project. Codex uses MXC with `workspace-write` to author, type-check, build, and export a new deck. It also runs the Chromium smoke check against the built site, which checks three slides, click reveals, rewind, reduced motion, and the PDF. The script rechecks the generated deck independently and keeps the Codex transcript and deck in the printed temporary directory.

Wait for `PASS` before publishing those assets. Run the check again if any asset changes. Run it on a Windows 11 host with MXC available under the device's policy. [Windows MXC guide](https://tjeerd-menno.github.io/fieldnotes-technical-infographics/#guide-windows-mxc) · [Codex Windows compatibility](https://learn.chatgpt.com/docs/windows/windows-sandbox#mxc-compatibility)

#### Fieldnotes v0.4.0 verification record

The automated verification used this command in the extracted Slidev starter, with the prompt piped to Codex on standard input.

```powershell
codex -c windows.sandbox=mxc -a never exec --ephemeral --skip-git-repo-check -s workspace-write --color never --json -
```

On the tested Windows host, the MXC sandbox allowed a write inside the workspace and denied a write to a sibling folder with `EPERM`. Codex CLI 0.174.0 loaded the Fieldnotes v0.4.0 `technical-infographics` skill, authored a three-slide deck and SVG figure, and passed `npm run check` and `npm run build`. Codex served the deck locally and verified both click reveals, rewind, and reduced motion in Chromium with zero page errors. It also exported the three-page PDF.

### Publish the npm package

Update the version in `package.json` and `package-lock.json`. Once the version is on `main`, open **Actions → Publish npm package → Run workflow**, select `main`, and enter the exact stable version. The workflow runs unit tests and installs the tarball for the CLI tests before publishing it with OIDC. Check the registry with `npm view @fieldnotes-ti/infographics version`.

#### Bootstrap a package and its trusted publisher

For the first npm release, an account with publish access to the `@fieldnotes-ti` scope must create the package. From the reviewed release commit on `main`, run `npm ci`, `npm run test:unit`, and `npm pack`. Set `FIELDNOTES_PACKAGE_TARBALL` to the tarball path and run `npm run test:cli`. Sign in with `npm login`, then publish that tarball with `npm publish ./fieldnotes-ti-infographics-0.4.2.tgz`, using the actual filename. The manifest sets the package's public access and registry.

After the first release, open the package's settings on npm and add a GitHub Actions trusted publisher. Enter `Tjeerd-menno` as the owner, `fieldnotes-technical-infographics` as the repository, and `publish-npm.yml` as the workflow filename. Leave the environment blank and enable **Allow npm publish**. Set up the publisher when the next version is ready and run it within two days to validate the connection. [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)

## Dependency references

[Diagram Design](https://github.com/cathrynlavery/diagram-design) is MIT licensed, with separate terms for its bundled icons. Its privacy policy covers Google Fonts requests and opt-in site fetching. Fieldnotes draws its own artwork in React and SVG and embeds its own fonts, so none of that applies here. [Third-party licenses](https://github.com/cathrynlavery/diagram-design/blob/main/THIRD_PARTY_LICENSES.md) · [Security policy](https://github.com/cathrynlavery/diagram-design/blob/main/SECURITY.md) · [Privacy policy](https://github.com/cathrynlavery/diagram-design/blob/main/PRIVACY.md) · [Node CI dependencies](https://github.com/cathrynlavery/diagram-design/blob/main/.github/ci/node/package.json) · [Python CI dependencies](https://github.com/cathrynlavery/diagram-design/blob/main/.github/ci/python/pyproject.toml)

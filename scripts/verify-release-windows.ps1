#Requires -Version 7.0
param(
    [Parameter(Mandatory)]
    [ValidatePattern('^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$')]
    [string] $ReleaseTag
)

$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Run this check on Windows 11 with Codex MXC support.' }

$repo = 'Tjeerd-menno/fieldnotes-technical-infographics'
$run = Join-Path ([IO.Path]::GetTempPath()) "fieldnotes-mxc-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
$assets = New-Item -ItemType Directory -Path (Join-Path $run 'assets') -Force
$fixture = Join-Path $PSScriptRoot 'release-smoke'
$version = $ReleaseTag.Substring(1)
$scopedLibrary = "fieldnotes-ti-infographics-$version.tgz"
$legacyLibrary = "fieldnotes-infographics-$version.tgz"
Write-Host "Release smoke test output: $run"

gh release download $ReleaseTag --repo $repo --dir $assets.FullName --pattern fieldnotes-plugin.zip --pattern fieldnotes-slidev-starter.zip --pattern $scopedLibrary --pattern $legacyLibrary
if ($LASTEXITCODE -ne 0) { throw "Could not download the three assets for $ReleaseTag." }
$libraries = @(Get-ChildItem -LiteralPath $assets.FullName -Name -File -Filter '*.tgz')
if ($libraries.Count -ne 1) { throw "Expected one Fieldnotes library tarball for $ReleaseTag." }
$library = $libraries[0]
$libraryPackage = if ($library -ceq $scopedLibrary) { '@fieldnotes-ti/infographics' } else { '@fieldnotes/infographics' }
Get-ChildItem -LiteralPath $assets.FullName -File | ForEach-Object {
    Write-Host "$($_.Name) SHA256 $((Get-FileHash -LiteralPath $_.FullName).Hash)"
}

Expand-Archive -LiteralPath (Join-Path $assets.FullName 'fieldnotes-plugin.zip') -DestinationPath $run
Expand-Archive -LiteralPath (Join-Path $assets.FullName 'fieldnotes-slidev-starter.zip') -DestinationPath $run
$plugin = Join-Path $run 'fieldnotes'
$project = Join-Path $run 'fieldnotes-slidev-starter'
$manifest = Get-Content -Raw -LiteralPath (Join-Path $plugin '.codex-plugin/plugin.json') | ConvertFrom-Json
if ($manifest.name -cne 'fieldnotes' -or "v$($manifest.version)" -cne $ReleaseTag -or $manifest.skills -cne './skills/') {
    throw 'The downloaded Codex plugin manifest does not match the release or its skill layout.'
}

$starter = Get-Content -Raw -LiteralPath (Join-Path $project 'package.json') | ConvertFrom-Json
if ($starter.dependencies.$libraryPackage -cnotin @("file:$library", "file:./$library") -or
    (Get-FileHash -LiteralPath (Join-Path $project $library)).Hash -cne
    (Get-FileHash -LiteralPath (Join-Path $assets.FullName $library)).Hash) {
    throw 'The Slidev starter must install the same library tarball attached to the release.'
}

# Discover the released skill in this project without changing the user's plugin installation.
$skills = New-Item -ItemType Directory -Path (Join-Path $project '.agents/skills') -Force
$skill = Join-Path $plugin 'skills/technical-infographics'
Copy-Item -LiteralPath $skill -Destination $skills.FullName -Recurse
$browserCheck = Join-Path $fixture 'browser-check.mjs'
Copy-Item -LiteralPath @((Join-Path $fixture 'BRIEF.md'), $browserCheck) -Destination $project

Push-Location -LiteralPath $project
$previousBrowserPath = $env:PLAYWRIGHT_BROWSERS_PATH
try {
    codex --version
    $probe = codex -c windows.sandbox=mxc sandbox --include-managed-config --permission-profile :workspace -- cmd.exe /d /c echo MXC_OK
    if ($LASTEXITCODE -ne 0 -or $probe -cnotcontains 'MXC_OK') { throw 'The native Windows MXC preflight failed.' }

    # MXC gives child processes a different LocalAppData directory.
    if (!$env:PLAYWRIGHT_BROWSERS_PATH) {
        $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $env:LOCALAPPDATA 'ms-playwright'
    }
    $browserPathConfig = 'shell_environment_policy.set.PLAYWRIGHT_BROWSERS_PATH=' +
        (ConvertTo-Json -InputObject $env:PLAYWRIGHT_BROWSERS_PATH -Compress)
    npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'The released Slidev starter failed npm ci.' }
    npx.cmd --no-install playwright-chromium install chromium
    if ($LASTEXITCODE -ne 0) { throw 'Chromium installation failed.' }

    $originalSlides = (Get-FileHash -LiteralPath 'slides.md').Hash
    $events = Join-Path $run 'codex-events.jsonl'
    $prompt = @'
Exercise the released Fieldnotes skill in this fresh Slidev starter.
Explicitly invoke $technical-infographics and read its packaged project copy with
Get-Content -Raw '.agents/skills/technical-infographics/SKILL.md'.
Follow the skill and its references. Use BRIEF.md as the source for a new three-slide deck.
Use these exact headings so the browser check can find them:
1. From draft to public guide
2. Publishing workflow
3. Release checklist
Create figures/publishing.tsx using the installed Fieldnotes React library.
On the second slide embed an accessible SVG named Publishing workflow diagram.
Initially show Draft, then reveal Review and Publish on successive clicks. Rewind must hide the last reveal.
Leave the starter dependencies, BRIEF.md, and browser-check.mjs as supplied.
After authoring, run npm run check, npm run build, and npm run export -- --output smoke-deck.pdf.
Run node browser-check.mjs yourself. It serves the production deck on loopback and checks real Chromium playback and the PDF.
Fix any failures and rerun the affected checks before reporting the result.
'@
    $prompt | codex -c windows.sandbox=mxc -a never exec --ignore-user-config -c $browserPathConfig --ephemeral --skip-git-repo-check -s workspace-write --color never --json - |
        Tee-Object -FilePath $events | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Codex exec failed. See $events." }

    $commands = Get-Content -LiteralPath $events | ForEach-Object { ConvertFrom-Json -InputObject $_ } |
        Where-Object { $_.type -ceq 'item.completed' -and $_.item.type -ceq 'command_execution' -and $_.item.exit_code -eq 0 } |
        ForEach-Object { $_.item }
    foreach ($pattern in @(
        '\bGet-Content\b[^\r\n]*\.agents[/\\]+skills[/\\]+technical-infographics[/\\]+SKILL\.md',
        '\bnpm(?:\.cmd)?\s+run\s+check\b',
        '\bnpm(?:\.cmd)?\s+run\s+build\b',
        '\bnpm(?:\.cmd)?\s+run\s+export\b'
    )) {
        if (!($commands.command -match $pattern)) {
            throw "Codex did not complete the required command matching $pattern. See $events."
        }
    }
    if (!($commands | Where-Object { $_.command -match 'node\s+browser-check\.mjs' -and $_.aggregated_output -match '(?m)^SLIDEV_OK:' })) {
        throw "Codex did not run the passing Chromium check. See $events."
    }
    if ((Get-FileHash -LiteralPath 'slides.md').Hash -ceq $originalSlides -or
        !(Test-Path -LiteralPath 'figures/publishing.tsx' -PathType Leaf)) {
        throw 'Codex did not author a new deck and its Fieldnotes figure.'
    }
    if ((Get-FileHash -LiteralPath 'browser-check.mjs').Hash -cne (Get-FileHash -LiteralPath $browserCheck).Hash) {
        throw 'The Chromium check changed during authoring.'
    }

    node browser-check.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Independent verification of the generated deck failed.' }
    Write-Host "PASS $ReleaseTag Windows MXC release smoke test. Evidence: $run"
}
finally {
    $env:PLAYWRIGHT_BROWSERS_PATH = $previousBrowserPath
    Pop-Location
}

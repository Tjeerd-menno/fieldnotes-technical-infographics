import { readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const plugin = 'plugins/fieldnotes';
const skill = join(plugin, 'skills/technical-infographics/SKILL.md');
const read = (file: string) => readFileSync(file, 'utf8');
const readJson = <T>(file: string): T => JSON.parse(read(file)) as T;

type Manifest = { name: string; version: string; description: string; skills?: string; $schema?: string };

describe('Fieldnotes plugin packaging', () => {
  it('keeps the portable and compatibility manifests on the same plugin identity', () => {
    const portable = readJson<Manifest>(join(plugin, 'plugin.json'));
    expect(portable.$schema).toBe('https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');

    const identity = { name: 'fieldnotes', version: portable.version, description: portable.description };
    expect(portable).toMatchObject(identity);
    expect(portable.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(portable.description).toBeTruthy();

    expect(readJson<Manifest>(join(plugin, '.claude-plugin/plugin.json'))).toMatchObject(identity);
    expect(readJson<Manifest>(join(plugin, '.codex-plugin/plugin.json'))).toMatchObject({
      ...identity, skills: './skills/'
    });
    expect(readJson<Manifest>(join(plugin, '.antigravity-plugin/plugin.json'))).toMatchObject({
      ...identity, $schema: 'https://antigravity.google/schemas/v1/plugin.json', displayName: 'Fieldnotes'
    });
  });

  it('lets both marketplaces resolve the same packaged skill', () => {
    const claude = readJson<{ name: string; plugins: { name: string; source: string }[] }>('.claude-plugin/marketplace.json');
    const codex = readJson<{ name: string; plugins: { name: string; source: { source: string; path: string } }[] }>('.agents/plugins/marketplace.json');
    expect(claude.name).toBe('fieldnotes-plugins');
    expect(codex.name).toBe(claude.name);
    expect(claude.plugins).toMatchObject([{ name: 'fieldnotes', source: `./${plugin}` }]);
    expect(codex.plugins).toMatchObject([{ name: 'fieldnotes', source: { source: 'local', path: `./${plugin}` } }]);
    expect(read(skill)).toMatch(/^---\s+name: technical-infographics\s+description: \S/);
  });

  it('bundles each local reference that the installed skill tells the agent to read', () => {
    const references = [...read(skill).matchAll(/\]\(([^):#]+\.md)\)/g)];
    expect(references).toHaveLength(2);
    for (const [, target] of references) {
      const file = resolve(dirname(skill), target);
      expect(relative(resolve(plugin), file)).not.toMatch(/^\.\./);
      expect(read(file).trim()).toMatch(/^#/);
    }
  });
});

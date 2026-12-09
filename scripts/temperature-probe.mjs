import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [input = 'examples/read-temperature.json', output = 'examples/slidev/temperature-probe'] = process.argv.slice(2);
const cli = fileURLToPath(new URL('../bin/fieldnotes.mjs', import.meta.url));
const result = spawnSync(process.execPath, [cli, 'render', input, '--out', output], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

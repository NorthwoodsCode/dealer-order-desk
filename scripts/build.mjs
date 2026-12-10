import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { root, pages, run } from './common.mjs';
const hash = createHash('sha256');
function add(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name))) {
    if (['bin', 'obj', 'node_modules'].includes(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) add(p); else { hash.update(path.relative(root, p)); hash.update(readFileSync(p)); }
  }
}
add(path.join(root, 'src'));
add(path.join(root, 'scripts'));
for (const name of ['package-lock.json', 'global.json', 'Directory.Build.props']) hash.update(readFileSync(path.join(root, name)));
const buildId = process.env.BUILD_ID || `local-${hash.digest('hex').slice(0, 12)}`;
if (!/^[a-zA-Z0-9-]{1,64}$/.test(buildId)) throw new Error('Invalid BUILD_ID');
// Clean generated publish output so previous fingerprinted assemblies cannot accumulate.
const output = path.join(root, 'src/DealerOrderDesk.Wasm/bin/Release/net10.0/publish/wwwroot');
rmSync(path.dirname(output), { recursive: true, force: true });
run('dotnet', ['publish', 'src/DealerOrderDesk.Wasm', '-c', 'Release', '--no-restore', `-p:BuildId=${buildId}`]);
run('npm', ['run', 'typecheck']);
// Clean only our generated static output. Never touch origin storage or unrelated projects.
rmSync(pages, { recursive: true, force: true });
run('node', ['node_modules/vite/bin/vite.js', 'build', '--config', 'src/dealer-order-desk-web/vite.config.ts'],
  { env: { ...process.env, VITE_BUILD_ID: buildId } });
mkdirSync(path.join(pages, 'runtime', buildId), { recursive: true });
cpSync(output, path.join(pages, 'runtime', buildId), { recursive: true,
  filter: p => !p.endsWith('.gz') && !p.endsWith('.br') && !p.endsWith('.pdb') });
writeFileSync(path.join(pages, '.nojekyll'), '');
writeFileSync(path.join(pages, 'build.json'), JSON.stringify({ buildId, builtAt: new Date().toISOString() }, null, 2));
console.log(`Assembled ${buildId} at ${pages}`);

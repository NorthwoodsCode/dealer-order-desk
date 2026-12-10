import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
export const root = fileURLToPath(new URL('../', import.meta.url));
export const pages = path.join(root, 'artifacts/pages');
export function run(command, args, extra = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', ...extra });
  if (result.error) throw new Error(`Cannot run ${command}: ${result.error.message}. See README prerequisites.`);
  if (result.status !== 0) throw new Error(`${command} failed (${result.status}).`);
}

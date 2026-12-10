import {run} from './common.mjs';
if (Number(process.versions.node.split('.')[0]) !== 24) throw new Error('Node 24 LTS is required. Use the version in .nvmrc.');
run('dotnet',['--version']);
run('dotnet',['workload','restore']);
run('npm',['ci']);
run('dotnet',['restore','--locked-mode']);
console.log('Dependencies restored. Run npm run setup:e2e, then npm run verify.');

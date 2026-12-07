/* ============================================================
   Build da Vercel (buildCommand)
   ------------------------------------------------------------
   Compila o client (npm install + npm run build em client/).
   O site real fica em client/dist — sem página "em breve".
   ============================================================ */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CLIENT = path.join(ROOT, 'client');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(args, cwd) {
  const r = spawnSync(npm, args, { cwd, stdio: 'inherit', shell: true });
  if (r.status !== 0) {
    console.error(`Falha ao executar: npm ${args.join(' ')}`);
    process.exit(r.status || 1);
  }
}

run(['install', '--include=dev'], CLIENT);
run(['run', 'build'], CLIENT);

// Versão única por build/deploy. O servidor usa isto para avisar
// os utilizadores uma única vez quando há uma atualização nova.
try {
  const commit =
    process.env.RAILWAY_GIT_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    'build';
  const version = `${commit}-${Date.now()}`;
  fs.writeFileSync(
    path.join(CLIENT, 'dist', 'version.json'),
    JSON.stringify({ version, builtAt: new Date().toISOString() }, null, 2),
  );
  console.log(`Versão do build: ${version}`);
} catch (e) {
  console.error('Não consegui escrever client/dist/version.json:', e.message);
}

console.log('Build concluído: site real em client/dist.');

import { spawn, spawnSync } from 'node:child_process';

// 1. Initial TypeScript build so dist/main.js exists before node --watch starts
const initial = spawnSync('npx', ['tsc', '-p', 'tsconfig.plans-host.json'], {
  stdio: 'inherit',
  shell: true,
});
if (initial.status !== 0) {
  process.exit(initial.status ?? 1);
}

// 2. Start TypeScript watcher + Node --watch server
const tscWatch = spawn('npx', ['tsc', '-p', 'tsconfig.plans-host.json', '--watch', '--preserveWatchOutput'], {
  stdio: 'inherit',
  shell: true,
});

const serverWatch = spawn(process.execPath, ['--watch', '--import', './src/core/runtime/register-dist-alias.mjs', '--env-file=.env', 'dist/main.js'], {
  stdio: 'inherit',
});

function shutdown(signal) {
  tscWatch.kill(signal);
  serverWatch.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
serverWatch.on('exit', (code) => {
  tscWatch.kill();
  process.exit(code ?? 0);
});

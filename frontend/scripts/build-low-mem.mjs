import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const binDir = path.join(frontendDir, 'node_modules', '.bin');
const isWin = process.platform === 'win32';
const cmd = (name) => path.join(binDir, isWin ? `${name}.cmd` : name);

const baseNodeOpts = process.env.NODE_OPTIONS?.includes('--max-old-space-size=')
  ? process.env.NODE_OPTIONS
  : [process.env.NODE_OPTIONS, '--max-old-space-size=2048'].filter(Boolean).join(' ');

const steps = [
  { label: 'Step 1/3: TypeScript check (prod only)', bin: cmd('tsc'), args: ['--noEmit'], env: {} },
  { label: 'Step 2/3: ESLint check', bin: cmd('next'), args: ['lint'], env: {} },
  {
    label: 'Step 3/3: Next.js production build (webpack only)',
    bin: cmd('next'),
    args: ['build'],
    env: { NEXT_SKIP_INLINE_CHECKS: '1', NEXT_LOW_MEM: '1', NEXT_TELEMETRY_DISABLED: '1' },
  },
];

for (const step of steps) {
  console.log(`\n[build:low-mem] ${step.label}...`);
  const res = spawnSync(step.bin, step.args, {
    cwd: frontendDir,
    stdio: 'inherit',
    shell: isWin,
    env: {
      ...process.env,
      NODE_OPTIONS: baseNodeOpts,
      ...step.env,
    },
  });
  if (res.status !== 0) {
    console.error(`[build:low-mem] Failed at: ${step.label} (exit ${res.status ?? 1})`);
    process.exit(res.status ?? 1);
  }
}

console.log('\n[build:low-mem] Complete — all checks and production build passed cleanly.');

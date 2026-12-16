// Starts the backend and frontend together with one command: npm run dev
// Uses only Node's built-in child_process module (no extra packages).
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const apps = [
  { name: 'backend ', dir: 'backend', color: '\x1b[33m' },
  { name: 'frontend', dir: 'frontend', color: '\x1b[36m' },
];

const children = apps.map(({ name, dir, color }) => {
  const child = spawn(npm, ['run', 'dev'], { cwd: dir, shell: process.platform === 'win32' });
  const print = (data) => data.toString().split('\n').filter(Boolean).forEach((line) => console.log(`${color}[${name}]\x1b[0m ${line}`));
  child.stdout.on('data', print);
  child.stderr.on('data', print);
  child.on('exit', (code) => console.log(`${color}[${name}]\x1b[0m stopped (code ${code})`));
  return child;
});

// Ctrl+C stops both
process.on('SIGINT', () => {
  children.forEach((c) => c.kill('SIGINT'));
  process.exit(0);
});

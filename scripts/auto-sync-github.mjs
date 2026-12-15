import {watch} from 'node:fs';
import {execFile} from 'node:child_process';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';

const execFileAsync = promisify(execFile);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const once = process.argv.includes('--once');

const IGNORE_RE = /(?:^|\/)(?:\.git|\.private|node_modules|dist|test-results|playwright-report|\.DS_Store)(?:\/|$)|\.(?:sqlite(?:-\w+)?|key|pem|crt|log)$|(?:^|\/)\.env(?:\.|$)/;
const FORBIDDEN_STAGE_RE = /(?:^|\/)(?:\.private|node_modules|dist)(?:\/|$)|\.(?:sqlite(?:-\w+)?|key|pem|crt)$|(?:^|\/)\.env(?:\.|$)/;

const gitEnv = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  LIFELOG_SKIP_AUTO_PUSH: '1',
};

async function git(args) {
  return execFileAsync('git', args, {cwd: root, env: gitEnv, timeout: 60000});
}

let running = false;
let rerunQueued = false;

export async function syncOnce() {
  if (running) {
    rerunQueued = true;
    return {skipped: true};
  }
  running = true;
  try {
    await git(['add', '-A']);
    const {stdout} = await git(['diff', '--cached', '--name-only']);
    const files = stdout.split('\n').map(s => s.trim()).filter(Boolean);
    if (!files.length) return {changed: 0};

    const blocked = files.filter(f => FORBIDDEN_STAGE_RE.test(f));
    if (blocked.length) {
      await git(['reset']);
      throw Error('Blocked auto-sync of sensitive/build files: ' + blocked.join(', '));
    }

    const head = files.slice(0, 3).join(', ');
    const suffix = files.length > 3 ? ` (+${files.length - 3} more)` : '';
    const msg = `Auto-sync: update ${head}${suffix}`;
    await git(['commit', '-m', msg]);
    await git(['push', 'origin', 'main']);
    console.log(`[auto-sync ${new Date().toLocaleTimeString()}] Pushed ${files.length} file(s) to origin/main (${head}${suffix})`);
    return {changed: files.length, files};
  } finally {
    running = false;
    if (rerunQueued && !once) {
      rerunQueued = false;
      scheduleSync(1500);
    }
  }
}

let timer = null;
function scheduleSync(delayMs = 4000) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    syncOnce().catch(err => console.error('[auto-sync error]', err.message));
  }, delayMs);
}

if (once) {
  syncOnce().catch(err => {
    console.error('[auto-sync error]', err.message);
    process.exitCode = 1;
  });
} else {
  await syncOnce().catch(err => console.error('[auto-sync startup]', err.message));
  console.log(`[auto-sync] Watching ${root} -> origin/main (debounced 4s, secrets blocked)`);
  const watcher = watch(root, {recursive: true}, (_event, filename) => {
    if (!filename) {
      scheduleSync();
      return;
    }
    const clean = String(filename).replaceAll('\\', '/');
    if (IGNORE_RE.test(clean)) return;
    scheduleSync();
  });
  const stop = () => {
    clearTimeout(timer);
    watcher.close();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

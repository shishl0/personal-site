// Helpers for the negative-path tests: a throw-away copy of the project, a child-process build and file hashes.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { ROOT } from './paths.mjs';

const tempDirs = [];

/** Copies scripts/, src/, assets/ and content/ to a fresh temporary directory and returns its path. */
export function makeTempProject() {
  const dir = mkdtempSync(join(tmpdir(), 'site-test-'));
  tempDirs.push(dir);
  for (const name of ['scripts', 'src', 'assets', 'content']) cpSync(join(ROOT, name), join(dir, name), { recursive: true });
  return dir;
}

export function removeTempProjects() {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
}

/** Runs `node scripts/build.mjs [args]` in `dir`. Never touches the real dist/ (the script writes next to itself). */
export function runBuild(dir, args = [], env = {}) {
  const r = spawnSync(process.execPath, [join(dir, 'scripts', 'build.mjs'), ...args], {
    cwd: dir, encoding: 'utf8', env: { ...process.env, SITE_URL: '', ...env },
  });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '', output: `${r.stdout || ''}${r.stderr || ''}` };
}

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
export const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

/** Edits content/<lang>.json inside a temp project with `mutate(data)`. */
export function editContent(dir, lang, mutate) {
  const file = join(dir, 'content', `${lang}.json`);
  const data = readJson(file);
  mutate(data);
  writeJson(file, data);
}

export function listFiles(dir) {
  const out = [];
  const visit = (d) => {
    for (const name of readdirSync(d).sort()) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) visit(full); else out.push(relative(dir, full).split('\\').join('/'));
    }
  };
  visit(dir);
  return out;
}

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** { 'en/index.html': sha256, ... } for every file below dir. */
export function hashTree(dir) {
  const map = {};
  for (const rel of listFiles(dir)) map[rel] = sha256(readFileSync(join(dir, rel)));
  return map;
}

export function diffTrees(a, b) {
  const changed = [];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[key] !== b[key]) changed.push(key);
  return changed.sort();
}

// Reading the three content files and the checks the tests share (also used on mutated copies, as positive controls).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT, DIST, LANGS } from './paths.mjs';

export function loadContent(dir = CONTENT) {
  return Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(join(dir, `${l}.json`), 'utf8'))]));
}

/** Flattens to Map(path -> leaf); arrays by index, empty arrays/objects become the string '<empty list or object>'. */
export function flatten(value, path = '', out = new Map()) {
  if (Array.isArray(value)) {
    if (value.length === 0) out.set(path, '<empty list or object>');
    value.forEach((v, i) => flatten(v, path ? `${path}.${i}` : String(i), out));
  } else if (value !== null && typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 0) out.set(path, '<empty list or object>');
    for (const k of keys) flatten(value[k], path ? `${path}.${k}` : k, out);
  } else {
    out.set(path, value);
  }
  return out;
}

export const get = (obj, path) => path.split('.').reduce((v, k) => (v === null || v === undefined ? undefined : v[k]), obj);

/** Problems with the key sets of the language files: [`content/ru.json: key 'a.b' is missing (exists in kk, en)`]. */
export function keyParityProblems(content) {
  const flat = Object.fromEntries(LANGS.map((l) => [l, flatten(content[l])]));
  const all = new Set(LANGS.flatMap((l) => [...flat[l].keys()]));
  const problems = [];
  for (const key of [...all].sort()) {
    const have = LANGS.filter((l) => flat[l].has(key));
    for (const l of LANGS) if (!flat[l].has(key)) problems.push(`content/${l}.json: key '${key}' is missing (exists in ${have.join(', ')})`);
  }
  return problems;
}

/** Problems with values: empty strings, empty lists/objects, wrong types. */
export function emptyValueProblems(content) {
  const problems = [];
  for (const l of LANGS) {
    for (const [key, value] of flatten(content[l])) {
      if (value === '<empty list or object>') problems.push(`content/${l}.json: '${key}' is an empty list or object`);
      else if (typeof value === 'string' && value.trim() === '') problems.push(`content/${l}.json: '${key}' is empty`);
      else if (typeof value !== 'string' && typeof value !== 'boolean') problems.push(`content/${l}.json: '${key}' is neither text nor true/false`);
    }
  }
  return problems;
}

/** Placeholders [[FACT: ...]] in the three content files: [`content/en.json: 'a.b' has [[FACT: ...]]`]. */
export function placeholderProblemsInContent(content) {
  const problems = [];
  for (const l of LANGS) {
    for (const [key, value] of flatten(content[l])) {
      if (typeof value === 'string' && value.includes('[[FACT:')) problems.push(`content/${l}.json: '${key}' still has a [[FACT: ...]] placeholder`);
    }
  }
  return problems;
}

/** Every text file below dir that contains "[[FACT:" (used on dist/ and on temporary builds). */
export function placeholderProblemsInTree(dir = DIST) {
  const problems = [];
  const visit = (d) => {
    for (const name of readdirSync(d)) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) { visit(full); continue; }
      if (/\.(woff2|png|jpg|pdf)$/i.test(name)) continue;
      if (readFileSync(full, 'utf8').includes('[[FACT:')) problems.push(`${full.slice(dir.length + 1)}: contains a [[FACT: ...]] placeholder`);
    }
  };
  if (existsSync(dir)) visit(dir);
  return problems;
}

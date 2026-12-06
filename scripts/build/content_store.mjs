// scripts/build/content_store.mjs — ContentStore: reads content/<lang>.json and gives templates checked access to it.
// Exports: loadContent() -> { kk, ru, en }, each { lang, file, data, flat }; reader(entry) -> checked reader;
// EMPTY, the marker the validator looks for in `flat` (an empty list or object).

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BuildError, LANGS, ROOT } from './shared.mjs';

export const EMPTY = Symbol('empty list or object');

function flatten(value, path, out) {
  if (Array.isArray(value)) {
    if (value.length === 0) out.set(path, EMPTY);
    value.forEach((v, i) => flatten(v, path ? `${path}.${i}` : String(i), out));
  } else if (value !== null && typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 0) out.set(path, EMPTY);
    for (const k of keys) flatten(value[k], path ? `${path}.${k}` : k, out);
  } else {
    out.set(path, value);
  }
  return out;
}

export function loadContent() {
  const store = {};
  for (const lang of LANGS) {
    const file = `content/${lang}.json`;
    const full = join(ROOT, file);
    if (!existsSync(full)) throw new BuildError(`${file}: file not found`);
    let data;
    try {
      data = JSON.parse(readFileSync(full, 'utf8'));
    } catch (err) {
      throw new BuildError(`${file}: not valid JSON (${err.message})`);
    }
    store[lang] = { lang, file, data, flat: flatten(data, '', new Map()) };
  }
  return store;
}

// A reader gives templates checked access to one language file; a missing key names file and key.
export function reader(entry, prefix = '') {
  const full = (p) => (p === '' ? prefix : prefix ? `${prefix}.${p}` : p);   // '' = the node itself (items of a list of strings)
  const lookup = (p) => {
    let v = entry.data;
    for (const part of full(p).split('.')) v = v !== null && typeof v === 'object' ? v[part] : undefined;
    return v;
  };
  const fail = (p, what) => { throw new BuildError(`${entry.file}: key '${full(p)}' is missing or is not ${what}`); };
  return {
    lang: entry.lang,
    has: (p) => lookup(p) !== undefined,
    text(p) { const v = lookup(p); if (typeof v !== 'string') fail(p, 'text'); return v; },
    flag(p) { const v = lookup(p); if (typeof v !== 'boolean') fail(p, 'true/false'); return v; },
    each(p) {
      const v = lookup(p);
      if (!Array.isArray(v)) fail(p, 'a list');
      return v.map((_, i) => reader(entry, `${full(p)}.${i}`));
    },
  };
}

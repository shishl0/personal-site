// scripts/build.mjs — turns content/<lang>.json + src/ into the static site in dist/ (entry point of the build).
// Node >= 20, no dependencies (only node: built-in modules and the modules in scripts/build/).
//
//   node scripts/build.mjs             build; reports how many [[FACT: ...]] placeholders remain
//   node scripts/build.mjs --strict    fail (exit 1, nothing written) while any placeholder remains
//   SITE_URL=https://example.com node scripts/build.mjs   optional: absolute canonical/hreflang URLs
//
// Pipeline (see docs/diagrams/class_build.mmd), one module per box in scripts/build/:
//   content_store (load) -> validator (validate, placeholders) -> renderer (render) -> site_writer (write, verify).
// Output is deterministic: no timestamps, fixed ordering.

import { rmSync } from 'node:fs';
import { loadContent } from './build/content_store.mjs';
import { renderAll } from './build/renderer.mjs';
import { BuildError, DIST, LANGS } from './build/shared.mjs';
import { PAGE_WEIGHT_LIMIT, verifyOutput, writeSite } from './build/site_writer.mjs';
import { placeholders, validate } from './build/validator.mjs';

const STRICT = process.argv.includes('--strict');

function siteUrl() {
  const raw = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (raw && !/^https:\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(raw)) {
    throw new BuildError(`SITE_URL must look like https://name.example (origin only, no path); got '${raw}'`);
  }
  return raw;
}

function main() {
  const base = siteUrl();
  const store = loadContent();
  const problems = validate(store);
  if (problems.length > 0) {
    throw new BuildError(`Content check failed (${problems.length} problem${problems.length === 1 ? '' : 's'}):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  }
  const keyCount = store.en.flat.size;
  const { found, total } = placeholders(store);

  if (STRICT && total > 0) {
    const perFile = LANGS.map((l) => `  content/${l}.json: ${found[l].length}`);
    const keys = [...new Set(LANGS.flatMap((l) => found[l]))].map((k) => `    ${k}`);
    throw new BuildError(`--strict: ${total} unresolved [[FACT: ...]] placeholder(s). Nothing was written.\n${perFile.join('\n')}\n  keys (in at least one language):\n${keys.join('\n')}`);
  }

  const files = renderAll(store, base);
  const { fontBytes } = writeSite(files);
  const { problems: outProblems, heaviest } = verifyOutput(files, fontBytes);
  if (outProblems.length > 0) {
    rmSync(DIST, { recursive: true, force: true });   // F5: never leave a failed dist/ that the deploy script could upload
    throw new BuildError(`Output check failed (${outProblems.length}):\n${outProblems.map((p) => `  - ${p}`).join('\n')}`);
  }

  for (const [rel, html] of files) {
    const name = rel.replace(/\\/g, '/');
    const m = html.match(/<meta name="description" content="([^"]*)"/);
    if (m && [...m[1]].length > 160) console.warn(`warning: ${name}: meta description is ${[...m[1]].length} characters (search engines may cut it at about 160)`);
  }
  console.log(`Content check: OK (3 languages, ${keyCount} keys each, identical key sets, no empty values)`);
  console.log(`Placeholders [[FACT: ...]] still in content: ${total} (${LANGS.map((l) => `${l} ${found[l].length}`).join(', ')})${total ? ' - replace them before publishing; use --strict to make this an error' : ''}`);
  console.log(`Wrote ${files.size} HTML files and assets to dist/${base ? ` (absolute URLs use ${base})` : ''}`);
  console.log(`Page weight upper bound (largest HTML + CSS + all fonts): ${(heaviest / 1024).toFixed(1)} KB, limit ${PAGE_WEIGHT_LIMIT / 1024} KB`);
}

try {
  main();
} catch (err) {
  if (err instanceof BuildError) {
    console.error(`BUILD FAILED\n${err.message}`);
    process.exit(1);
  }
  throw err;
}

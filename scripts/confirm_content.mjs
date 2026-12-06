// scripts/confirm_content.mjs — records that the OWNER has read and confirmed the three content files (AC-19b, T-23).
//
//   node scripts/confirm_content.mjs          prints the current SHA-256 of content/kk.json, ru.json, en.json and what
//                                             would be written; writes NOTHING
//   node scripts/confirm_content.mjs --yes    writes content/owner_confirmation.json
//                                             { confirmedOn, by: "owner", files: { kk, ru, en } }
//
// Only the owner runs it with --yes, after reading the texts. If a content file changes afterwards, T-23 fails until the
// owner confirms again. As a module it exports hashContentFiles() and checkConfirmation() for the tests.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LANGS = ['kk', 'ru', 'en'];
const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = resolve(HERE, '..');
export const CONFIRMATION_FILE = 'content/owner_confirmation.json';
const HEX64 = /^[0-9a-f]{64}$/;

/** SHA-256 (hex) of the raw bytes of content/<lang>.json for kk, ru, en below `root`. */
export function hashContentFiles(root = DEFAULT_ROOT) {
  const out = {};
  for (const lang of LANGS) {
    const file = join(root, 'content', `${lang}.json`);
    if (!existsSync(file)) throw new Error(`content/${lang}.json: file not found`);
    out[lang] = createHash('sha256').update(readFileSync(file)).digest('hex');
  }
  return out;
}

/**
 * Compares a confirmation object with the real content files below `root`.
 * Returns a list of problems (empty = the owner's confirmation matches the files). `confirmation` is the parsed JSON,
 * or null/undefined when the file does not exist.
 */
export function checkConfirmation(confirmation, root = DEFAULT_ROOT) {
  const problems = [];
  if (confirmation === null || confirmation === undefined) {
    return [`owner has not confirmed the content: ${CONFIRMATION_FILE} is missing (the owner reads the texts, then runs: node scripts/confirm_content.mjs --yes)`];
  }
  if (typeof confirmation !== 'object' || Array.isArray(confirmation)) return [`${CONFIRMATION_FILE}: must be a JSON object`];
  if (typeof confirmation.confirmedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?$/.test(confirmation.confirmedOn)
      || Number.isNaN(Date.parse(confirmation.confirmedOn))) {
    problems.push(`${CONFIRMATION_FILE}: 'confirmedOn' must be an ISO date such as 2026-12-06`);
  }
  if (confirmation.by !== 'owner') problems.push(`${CONFIRMATION_FILE}: 'by' must be "owner"`);
  const current = hashContentFiles(root);
  for (const lang of LANGS) {
    const recorded = confirmation.files?.[lang];
    if (typeof recorded !== 'string' || !HEX64.test(recorded)) {
      problems.push(`${CONFIRMATION_FILE}: files.${lang} must be a SHA-256 hash (64 hex characters)`);
    } else if (recorded !== current[lang]) {
      problems.push(`content/${lang}.json: changed since the owner confirmed it (recorded ${recorded.slice(0, 12)}…, now ${current[lang].slice(0, 12)}…); the owner must read it again and confirm`);
    }
  }
  return problems;
}

/** Reads the confirmation file below `root`; null when it does not exist. */
export function readConfirmation(root = DEFAULT_ROOT) {
  const file = join(root, CONFIRMATION_FILE);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8'));
}

// ---------------------------------------------------------------- command line
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const yes = process.argv.includes('--yes');
  const hashes = hashContentFiles();
  const record = { confirmedOn: new Date().toISOString().slice(0, 10), by: 'owner', files: hashes };
  console.log('Current SHA-256 of the content files:');
  for (const lang of LANGS) console.log(`  content/${lang}.json  ${hashes[lang]}`);
  if (!yes) {
    console.log(`\nDry run: nothing was written. With --yes this would write ${CONFIRMATION_FILE}:`);
    console.log(JSON.stringify(record, null, 2));
    console.log('\nRun with --yes only after YOU (the owner) have read the Kazakh, Russian and English texts.');
  } else {
    writeFileSync(join(DEFAULT_ROOT, CONFIRMATION_FILE), `${JSON.stringify(record, null, 2)}\n`);
    console.log(`\nWrote ${CONFIRMATION_FILE} (confirmed on ${record.confirmedOn}).`);
  }
}

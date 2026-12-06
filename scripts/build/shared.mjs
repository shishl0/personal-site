// scripts/build/shared.mjs — what several build modules need: the project root, dist/, the languages, BuildError.
// Exports: ROOT (found from this file's location, never from the working directory), DIST, LANGS, BuildError.

import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');   // scripts/build/ -> project root
export const DIST = join(ROOT, 'dist');
export const LANGS = ['kk', 'ru', 'en'];                      // order of the language selector

export class BuildError extends Error {}

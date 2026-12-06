// scripts/privacy_scan.mjs — detector for private details in the site output, the content files and the documents
// (AC-29, T-07, risk R-03 / E-01).
//
//   node scripts/privacy_scan.mjs dist content docs     scan the folders; exit 1 when anything is found, 0 when clean
//   node scripts/privacy_scan.mjs --json dist           machine-readable output
//
// As a module:  import { scan, scanTree } from './privacy_scan.mjs';  scan(text, fileName) -> findings
//
// A finding is { file, line, rule, excerpt }. The excerpt is DELIBERATELY REDACTED (first two characters and the length),
// so that a real identifier that is found is not copied into a test report or a log.
//
// Two modes, chosen from the file name:
//   * site mode (dist/, content/, anything not under docs/): bare words are findings, because the site has no reason
//     to use a street word or a grade word at all;
//   * prose mode (files under docs/): the documents have to talk about the policy ("no grades, no street address"),
//     so a street word or grade word is a finding only when it carries a value (a number, a street name, a score).
//     Identifiers (student ID, 12-digit number, phone-like number, e-mail address, mailto:) are findings in every mode.
//
// No dependencies: node:fs and node:path only. Contains no real identifier.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------- patterns
const NB = '(?<![\\p{L}\\p{N}_])';           // not preceded by a letter, digit or underscore
const NA = '(?![\\p{L}\\p{N}_])';            // not followed by a letter, digit or underscore

const STREET_WORDS = '(?:ул\\.|улица|көш\\.|көшесі|проспект|мкр\\.?|микрорайон|дом|кв\\.|street|apt\\.?|d\\.)';
const GRADE_WORDS = '(?:GPA|average\\s+mark|средний\\s+балл|орташа\\s+балл)';
const VALUE = '[\\s:=—–-]{0,4}(?:is|of|составляет|-)?\\s*\\d';   // a number after the word

const RULES_ALL = [
  // student-ID shape, e.g. two digits, one capital letter, six digits
  { rule: 'student-id', re: /\b\d{2}\s?[A-Za-z]\s?\d{6}\b/g },   // also lower case and with spaces (review F9)
  // a 12-digit number (IIN-like). In prose a whole path segment (a temporary-folder id such as /tmp/x/123456789012/y) is not one.
  { rule: 'iin-12-digits', re: /\b\d{12}\b/g, skip: (text, i, m, prose) => prose && text[i - 1] === '/' && text[i + m.length] === '/' },
  // the words IIN / ИИН / ЖСН used as a label for a value
  { rule: 'iin-label', re: new RegExp(`${NB}(?:ИИН|ЖСН|IIN)${NA}[\\s:№#=.\\-–—]{0,3}\\d`, 'gu') },
  // any e-mail address (the domain must end in letters, so "package@1.2.3" is not one) and any mailto:
  { rule: 'email', re: /(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}(?![\w-])/g },
  { rule: 'mailto', re: /mailto:[\w.+%-]+/gi },                                   // a mailto: link with a target
  // a letter grade next to a percentage, in both orders
  { rule: 'letter-grade-percent', re: /(?<![\p{L}\p{N}_])[A-F][+-]?\s*[([]?\s*\d{1,3}(?:[.,]\d+)?\s*%|\d{1,3}(?:[.,]\d+)?\s*%\s*[)\]]?\s*[(-]?\s*[A-F][+-]?(?![\p{L}\p{N}_])/gu },
  // a street word followed by a number or by a name, or a name followed by "street" and a number
  { rule: 'street-value', re: new RegExp(`${NB}${STREET_WORDS}\\s*[№#]?\\s*\\d`, 'giu') },
  { rule: 'street-name', re: new RegExp(`${NB}(?:ул\\.|улица|көш\\.|проспект)\\s*\\p{Lu}\\p{L}+`, 'gu') },
  { rule: 'street-name', re: /\p{Lu}\p{L}+\s+(?:street|көшесі)\s*,?\s*\d/gu },
  // a grade word followed by a value
  { rule: 'grade-value', re: new RegExp(`${NB}${GRADE_WORDS}${VALUE}`, 'giu') },
];

const RULES_SITE_ONLY = [
  { rule: 'mailto', re: /mailto:/gi },                                                 // the site must not even contain the word
  { rule: 'street-word', re: new RegExp(`${NB}${STREET_WORDS}${NA}`, 'gu') },
  { rule: 'street-word', re: new RegExp(`${NB}(?:Street|STREET|Apt\\.?)${NA}`, 'gu') },
  { rule: 'grade-word', re: new RegExp(`${NB}${GRADE_WORDS}${NA}`, 'giu') },
  { rule: 'iin-word', re: new RegExp(`${NB}(?:ИИН|ЖСН|IIN)${NA}`, 'gu') },
];

// phone-like numbers
const PHONE_KZ_RU = [
  { rule: 'phone', re: /(?<![\w.])\+7[ \t\u00a0\-().]*(?:\d[ \t\u00a0\-().]*){10}(?!\d)/g },           // +7 and ten digits
  { rule: 'phone', re: /(?<![\w.+])8[ \t\u00a0\-().]*(?:\d[ \t\u00a0\-().]*){10}(?!\d)/g },             // 8 and ten digits
];
const PHONE_GENERIC = /(?<![\w.+/#-])\+?\(?\d[\d \t\u00a0\-().]{8,22}\d(?![\w])/g;                // 10-15 digits with separators

// values that look like numbers but are not phone numbers: they are blanked before the phone rules run
const VERSION_RE = /\bv?\d+(?:\.\d+){1,3}(?:-[\w.]+)?(?!\d|\.\d)/g;   // not followed by another dotted group: "7.000.000.00.00" is no version
// a dotted number shaped like a phone number (3.3.2.2 or 3.3.4 digits) stays visible to the phone rules; real versions such as 158.0.8127.108 do not have this shape
const DOTTED_PHONE = /^v?(?:\d{3}\.\d{3}\.\d{2}\.\d{2}|\d{3}\.\d{3}\.\d{4})$/;
const ALLOW_LIST = [
  /\b[0-9a-fA-F]{32,}\b/g,                                                                     // sha256 / md5 hashes
  /\b\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?(?!\d)/g,   // ISO dates and times
  VERSION_RE,                                                                                   // versions 1.2.3, decimals (except numbers shaped like a dotted phone number)
  /\bU\+[0-9A-Fa-f?]+(?:-[0-9A-Fa-f]+)?/g,                                                      // unicode ranges in CSS
  /\b(?:19|20)\d{2}(?:\s*[–-]\s*(?:19|20)\d{2})?\b/g,                                           // years and year ranges
];

const TEXT_EXTENSIONS = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.json', '.md', '.mmd', '.txt', '.svg', '.xml', '.csv', '.py', '.sh', '.yml', '.yaml', '.htaccess', '.cfg', '.toml', '']);

/** What `node scripts/privacy_scan.mjs` and test T-07 scan: the site, its content, the documents and the files that go to the public repository. */
export const DEFAULT_SCOPE = ['dist', 'content', 'docs', 'src', 'README.md', 'AGENTS.md', 'package.json'];

const isProse = (fileName) => /(^|[\\/])docs[\\/]|(^|[\\/])(README|AGENTS)\.md$/.test(String(fileName).replace(/^\.[\\/]/, ''));

const blank = (text, re, keep = () => false) => text.replace(re, (m) => (keep(m) ? m : ' '.repeat(m.length)));

const redact = (s) => `${[...s].slice(0, 2).join('')}…[${[...s].length} chars]`;

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

/**
 * Looks for private details in `text`. Returns [{ file, line, rule, excerpt }]. `fileName` selects site or prose mode
 * (anything under docs/ is prose) and is copied into the findings.
 */
export function scan(text, fileName = '<text>') {
  const findings = [];
  const seen = new Set();
  const add = (rule, index, matched) => {
    const key = `${rule}:${index}`;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({ file: fileName, line: lineOf(text, index), rule, excerpt: redact(matched.trim()) });
  };

  const prose = isProse(fileName);
  const rules = prose ? RULES_ALL : [...RULES_ALL, ...RULES_SITE_ONLY];
  for (const { rule, re, skip } of rules) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      if (skip && skip(text, m.index, m[0], prose)) continue;
      add(rule, m.index, m[0]);
    }
  }

  // phone numbers: first blank everything on the allow-list (same length, so line numbers stay right)
  let masked = text;
  for (const re of ALLOW_LIST) masked = blank(masked, re, re === VERSION_RE ? (m) => DOTTED_PHONE.test(m) : undefined);
  for (const { rule, re } of PHONE_KZ_RU) for (const m of masked.matchAll(re)) add(rule, m.index, m[0]);
  for (const m of masked.matchAll(PHONE_GENERIC)) {
    const digits = m[0].replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 15) add('phone', m.index, m[0]);
  }
  return findings.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
}

/** Text that a human would read from a file: for SVG only the text nodes (path data is full of numbers). */
function readableText(path) {
  const raw = readFileSync(path, 'utf8');
  return extname(path).toLowerCase() === '.svg' ? raw.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ') : raw;
}

function listTextFiles(dir) {
  const out = [];
  const visit = (d) => {
    for (const name of readdirSync(d).sort()) {
      if (name === 'node_modules' || name === '.git') continue;
      const full = join(d, name);
      const st = statSync(full);
      if (st.isDirectory()) visit(full);
      else if (TEXT_EXTENSIONS.has(extname(name).toLowerCase()) && !name.endsWith('.woff2')) out.push(full);
    }
  };
  visit(dir);
  return out;
}

/** Scans every text file below the given folders (paths relative to `cwd`). Returns { files, findings }. */
export function scanTree(folders, { cwd = process.cwd() } = {}) {
  const findings = [];
  let files = 0;
  for (const folder of folders) {
    const dir = resolve(cwd, folder);
    if (!existsSync(dir)) { findings.push({ file: folder, line: 0, rule: 'missing-folder', excerpt: 'folder does not exist' }); continue; }
    for (const file of statSync(dir).isFile() ? [dir] : listTextFiles(dir)) {
      files += 1;
      let text;
      try { text = readableText(file); } catch { continue; }
      if (text.includes('\u0000')) continue;                                  // binary
      findings.push(...scan(text, relative(cwd, file).split('\\').join('/')));
    }
  }
  return { files, findings };
}

// ---------------------------------------------------------------- command line
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const folders = args.filter((a) => !a.startsWith('--'));
  if (folders.length === 0) folders.push(...DEFAULT_SCOPE);
  const { files, findings } = scanTree(folders);
  if (json) {
    console.log(JSON.stringify({ folders, files, findings }, null, 2));
  } else if (findings.length === 0) {
    console.log(`privacy scan: ${files} files in ${folders.join(', ')} - no findings`);
  } else {
    console.error(`privacy scan: ${findings.length} finding(s) in ${files} files (${folders.join(', ')}); excerpts are redacted`);
    for (const f of findings) console.error(`  ${f.file}:${f.line}  [${f.rule}]  ${f.excerpt}`);
  }
  process.exit(findings.length === 0 ? 0 : 1);
}

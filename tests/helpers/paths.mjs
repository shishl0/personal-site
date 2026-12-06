// Shared constants and the list of the 23 expected HTML files.
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
// TEST_DIST=/some/folder runs the whole suite against another build output (used to check that the tests can fail)
export const DIST = process.env.TEST_DIST ? resolve(process.env.TEST_DIST) : join(ROOT, 'dist');
export const CONTENT = join(ROOT, 'content');
export const DOCS = join(ROOT, 'docs');

export const LANGS = ['kk', 'ru', 'en'];                                   // order of the language selector
export const PAGES = ['home', 'education', 'subjects', 'interests', 'projects', 'plans', 'contact'];
export const LANG_NAMES = { kk: 'Қазақша', ru: 'Русский', en: 'English' };
export const KAZAKH_LETTERS = ['Ә', 'Ғ', 'Қ', 'Ң', 'Ө', 'Ұ', 'Ү', 'Һ', 'І'];

/** URL path of a content page: /ru/education/ ; the home page of a language is /ru/ */
export const pagePath = (lang, page) => `/${lang}/${page === 'home' ? '' : `${page}/`}`;

/** The 21 content pages as {lang, page, path}. */
export function contentPages() {
  return LANGS.flatMap((lang) => PAGES.map((page) => ({ lang, page, path: pagePath(lang, page) })));
}

/** The 23 expected URL paths: root, 7 pages x 3 languages, 404.html. */
export function expectedHtmlPaths() {
  return ['/', ...contentPages().map((p) => p.path), '/404.html'];
}

/** Path relative to dist/ of the file behind a URL path ("/ru/" -> "ru/index.html"). */
export function relFileForPath(urlPath) {
  const p = urlPath.split('#')[0].split('?')[0].replace(/^\/+/, '');
  return p === '' || p.endsWith('/') ? `${p}index.html` : p;
}

/** Language of a page by its URL path; "/" and "/404.html" are English documents (markup fact). */
export function langOfPath(urlPath) {
  const m = urlPath.match(/^\/(kk|ru|en)\//);
  return m ? m[1] : 'en';
}

/** Slug of a content page by its URL path ("/ru/education/" -> "education", "/ru/" -> "home"). */
export function pageOfPath(urlPath) {
  const m = urlPath.match(/^\/(?:kk|ru|en)\/(?:([a-z]+)\/)?$/);
  return m ? (m[1] || 'home') : null;
}

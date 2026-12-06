// scripts/build/validator.mjs — Validator: checks the loaded content and counts the [[FACT: ...]] placeholders.
// Exports: validate(store) -> list of problem messages (empty = fine); placeholders(store) -> { found, total }.

import { EMPTY } from './content_store.mjs';
import { LANGS } from './shared.mjs';

const PLACEHOLDER = /\[\[FACT:/g;

export function validate(store) {
  const problems = [];

  // 1. every value is non-empty text or true/false; no e-mail address is published (C-03)
  for (const lang of LANGS) {
    const { file, flat } = store[lang];
    for (const [key, value] of flat) {
      if (value === EMPTY) problems.push(`${file}: '${key}' is an empty list or object`);
      else if (typeof value === 'string') {
        if (value.trim() === '') problems.push(`${file}: '${key}' is empty`);
        else if (value.includes('@')) problems.push(`${file}: '${key}' contains the at sign; this site publishes no e-mail address`);
      } else if (typeof value !== 'boolean') {
        problems.push(`${file}: '${key}' must be text or true/false`);
      }
    }
  }

  // 2. identical key sets (arrays included, by index)
  const allKeys = new Set();
  for (const lang of LANGS) for (const key of store[lang].flat.keys()) allKeys.add(key);
  for (const key of [...allKeys].sort()) {
    const present = LANGS.filter((l) => store[l].flat.has(key));
    for (const lang of LANGS) {
      if (!store[lang].flat.has(key)) {
        problems.push(`${store[lang].file}: key '${key}' is missing (it exists in ${present.map((l) => `content/${l}.json`).join(', ')})`);
      }
    }
    const kinds = new Set(present.map((l) => typeof store[l].flat.get(key)));
    if (kinds.size > 1) problems.push(`key '${key}' has different types in the language files`);
  }

  // 3. each file declares its own language
  for (const lang of LANGS) {
    if (store[lang].data?.meta?.lang !== lang) problems.push(`${store[lang].file}: meta.lang must be '${lang}'`);
  }

  // 4. projects: a link only for public projects, https only, same decision in all languages
  const refItems = store.en.data?.pages?.projects?.items;
  if (Array.isArray(refItems)) {
    refItems.forEach((_, i) => {
      const per = LANGS.map((l) => store[l].data?.pages?.projects?.items?.[i]);
      for (const [n, item] of per.entries()) {
        const file = store[LANGS[n]].file;
        if (!item) continue;
        if (typeof item.public !== 'boolean') problems.push(`${file}: 'pages.projects.items.${i}.public' must be true or false`);
        if (item.public === true && !(typeof item.url === 'string' && /^https:\/\/\S+$/.test(item.url))) {
          problems.push(`${file}: 'pages.projects.items.${i}.url' must be an https:// address when 'public' is true`);
        }
      }
      const decisions = new Set(per.map((it) => JSON.stringify([it?.public, it?.url ?? null])));
      if (decisions.size > 1) problems.push(`pages.projects.items.${i}: 'public' and 'url' must be the same in all three language files`);
    });
  }
  // 5. contact links: only https://github.com/... and the same address in all three languages (C-03, AC-15)
  const refLinks = store.en.data?.contact?.links;
  if (Array.isArray(refLinks)) {
    refLinks.forEach((_, i) => {
      const urls = LANGS.map((l) => store[l].data?.contact?.links?.[i]?.url);
      for (const [n, url] of urls.entries()) {
        if (typeof url !== 'string' || !/^https:\/\/github\.com\/[A-Za-z0-9._\/-]+$/.test(url)) {
          problems.push(`${store[LANGS[n]].file}: 'contact.links.${i}.url' must be an https://github.com/... address`);
        }
      }
      if (new Set(urls).size > 1) problems.push(`contact.links.${i}.url must be the same in all three language files`);
    });
  }
  // 6. a key called 'url' is an https:// address in every list (F7 of the code review: no javascript: or http: URL anywhere)
  for (const lang of LANGS) {
    for (const [key, value] of store[lang].flat) {
      if (/(^|\.)url$/.test(key) && typeof value === 'string' && !/^https:\/\/\S+$/.test(value)) {
        problems.push(`${store[lang].file}: '${key}' must be an https:// address`);
      }
    }
  }
  return problems;
}

export function placeholders(store) {
  const found = {};
  let total = 0;
  for (const lang of LANGS) {
    found[lang] = [];
    for (const [key, value] of store[lang].flat) {
      if (typeof value === 'string') {
        const n = (value.match(PLACEHOLDER) || []).length;
        for (let i = 0; i < n; i += 1) found[lang].push(key);
        total += n;
      }
    }
  }
  return { found, total };
}

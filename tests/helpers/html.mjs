// A very small HTML parser and selector matcher for the generated pages (well-formed HTML, no scripts).
// Supports: tag, #id, .class, [attr], [attr="value"], compound selectors, descendant (space) and child (>) combinators,
// and comma-separated lists. Good enough for the markup produced by scripts/build.mjs; not a general parser.
import { readFileSync } from 'node:fs';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style']);

export function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

const TOKEN = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^\s=>/"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?)*)\s*(\/?)>|([^<]+|<)/gi;
const ATTR = /([^\s=>/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;

export function parseHtml(html) {
  const root = { type: 'root', tag: '#root', attrs: {}, children: [], parent: null };
  let cur = root;
  TOKEN.lastIndex = 0;
  let m;
  while ((m = TOKEN.exec(html)) !== null) {
    const [whole, closeTag, openTag, attrSrc, selfClose, text] = m;
    if (text !== undefined) {
      cur.children.push({ type: 'text', text: decodeEntities(text), parent: cur });
    } else if (closeTag) {
      const name = closeTag.toLowerCase();
      let n = cur;
      while (n && n !== root && n.tag !== name) n = n.parent;
      if (n && n !== root) cur = n.parent;
    } else if (openTag) {
      const tag = openTag.toLowerCase();
      const attrs = {};
      let a;
      ATTR.lastIndex = 0;
      while ((a = ATTR.exec(attrSrc || '')) !== null) {
        attrs[a[1].toLowerCase()] = decodeEntities(a[2] ?? a[3] ?? a[4] ?? '');
      }
      const el = { type: 'element', tag, attrs, children: [], parent: cur };
      cur.children.push(el);
      if (RAW.has(tag)) {
        const end = html.toLowerCase().indexOf(`</${tag}`, TOKEN.lastIndex);
        const stop = end === -1 ? html.length : end;
        if (stop > TOKEN.lastIndex) el.children.push({ type: 'text', text: html.slice(TOKEN.lastIndex, stop), parent: el });
        TOKEN.lastIndex = stop;
      } else if (!VOID.has(tag) && !selfClose) {
        cur = el;
      }
    }
    void whole;
  }
  return root;
}

export function readPage(file) {
  const html = readFileSync(file, 'utf8');
  return { html, root: parseHtml(html) };
}

// ---------------------------------------------------------------- selectors
function parseCompound(src) {
  const c = { tag: null, id: null, classes: [], attrs: [] };
  let rest = src;
  let m = rest.match(/^([a-zA-Z][\w-]*|\*)/);
  if (m) { c.tag = m[1] === '*' ? null : m[1].toLowerCase(); rest = rest.slice(m[0].length); }
  while (rest.length > 0) {
    if ((m = rest.match(/^#([\w-]+)/))) c.id = m[1];
    else if ((m = rest.match(/^\.([\w-]+)/))) c.classes.push(m[1]);
    else if ((m = rest.match(/^\[([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/))) {
      c.attrs.push([m[1].toLowerCase(), m[2] ?? m[3] ?? m[4] ?? null]);
    } else throw new Error(`unsupported selector part '${rest}' in '${src}'`);
    rest = rest.slice(m[0].length);
  }
  return c;
}

function parseSelector(sel) {
  // -> array of {compound, combinator} from left to right; combinator links to the previous step
  const steps = [];
  const re = /\s*(>)?\s*([^\s>]+)/g;
  let m;
  while ((m = re.exec(sel.trim())) !== null) {
    steps.push({ compound: parseCompound(m[2]), child: m[1] === '>' });
  }
  return steps;
}

function matchesCompound(el, c) {
  if (el.type !== 'element') return false;
  if (c.tag && el.tag !== c.tag) return false;
  if (c.id && el.attrs.id !== c.id) return false;
  if (c.classes.length) {
    const have = (el.attrs.class || '').split(/\s+/);
    if (!c.classes.every((k) => have.includes(k))) return false;
  }
  for (const [name, value] of c.attrs) {
    if (!(name in el.attrs)) return false;
    if (value !== null && el.attrs[name] !== value) return false;
  }
  return true;
}

function matchesSteps(el, steps, i) {
  if (!matchesCompound(el, steps[i].compound)) return false;
  if (i === 0) return true;
  if (steps[i].child) return el.parent && matchesSteps(el.parent, steps, i - 1);
  for (let p = el.parent; p; p = p.parent) if (matchesSteps(p, steps, i - 1)) return true;
  return false;
}

export function matches(el, selector) {
  return selector.split(',').some((s) => {
    const steps = parseSelector(s);
    return steps.length > 0 && matchesSteps(el, steps, steps.length - 1);
  });
}

export function walk(node, fn) {
  fn(node);
  for (const child of node.children || []) walk(child, fn);
}

export function queryAll(root, selector) {
  const out = [];
  walk(root, (n) => { if (n.type === 'element' && matches(n, selector)) out.push(n); });
  return out;
}

export const query = (root, selector) => queryAll(root, selector)[0] || null;

/** Text of a node with whitespace collapsed. */
export function textOf(node) {
  let s = '';
  walk(node, (n) => { if (n.type === 'text') s += n.text; });
  return s.replace(/\s+/g, ' ').trim();
}

/** Every non-blank text node below `node` (skipping <script>/<style>/<title> unless asked). */
export function textNodes(node, { skip = ['script', 'style'] } = {}) {
  const out = [];
  const visit = (n) => {
    if (n.type === 'element' && skip.includes(n.tag)) return;
    if (n.type === 'text') { if (n.text.trim() !== '') out.push(n.text.replace(/\s+/g, ' ').trim()); return; }
    for (const c of n.children || []) visit(c);
  };
  visit(node);
  return out;
}

export function attr(el, name) { return el?.attrs?.[name]; }

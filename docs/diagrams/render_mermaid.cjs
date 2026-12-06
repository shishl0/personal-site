// Renders every docs/diagrams/*.mmd to .svg with real Chrome + the mermaid package (dev tool only)
const fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const dir = process.argv[2];
const mermaidJs = fs.readFileSync(require.resolve('mermaid/dist/mermaid.min.js'), 'utf8');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  const p = await b.newPage();
  await p.setContent('<html><body><div id="o"></div></body></html>');
  await p.evaluate(mermaidJs);
  await p.evaluate(() => mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict', flowchart: { htmlLabels: false } }));
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mmd'))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const svg = await p.evaluate(async (s, id) => (await mermaid.render(id, s)).svg, src, 'd' + f.replace(/\W/g, ''));
    // put the SVG into the DOM (HTML parser fixes <br>), serialise as well-formed XML, and take a PNG of it
    const xml = await p.evaluate((s) => { const o = document.getElementById('o'); o.innerHTML = s; const el = o.querySelector('svg'); el.setAttribute('xmlns','http://www.w3.org/2000/svg'); return new XMLSerializer().serializeToString(el); }, svg);
    fs.writeFileSync(path.join(dir, f.replace('.mmd', '.svg')), xml);
    const el = await p.$('#o svg');
    await p.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 });
    await el.screenshot({ path: path.join(dir, f.replace('.mmd', '.png')) });
    console.log('rendered', f, xml.length, 'bytes');
  }
  await b.close();
})();

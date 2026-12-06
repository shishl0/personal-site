// md2pdf.cjs <input.md> <output.pdf> [title]
// Markdown -> HTML (pandoc) -> A4 PDF (headless Chrome). Dev tool for the report files only.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const [inp, out, title = 'Report'] = process.argv.slice(2);
const css = path.join(__dirname, 'report.css');
const html = out.replace(/\.pdf$/, '.html');
execFileSync('pandoc', [inp, '-f', 'markdown+pipe_tables+raw_html+fenced_code_blocks+backtick_code_blocks+yaml_metadata_block', '-t', 'html5', '-s',
  '--metadata', `title=${title}`, '--metadata', 'lang=en', '--embed-resources', '--css', css, '--resource-path', path.dirname(inp), '-o', html], { stdio: ['ignore', 'inherit', 'ignore'] });
(async () => {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  const p = await b.newPage();
  await p.goto('file://' + path.resolve(html), { waitUntil: 'networkidle0' });
  await p.pdf({ path: out, format: 'A4', printBackground: true, margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: `<div style="font-size:8px;width:100%;text-align:center;color:#555">${title} — page <span class="pageNumber"></span> / <span class="totalPages"></span></div>` });
  await b.close();
  fs.unlinkSync(html);
  console.log('wrote', out);
})();

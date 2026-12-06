// tools/build_pdfs.cjs <outDir> — builds 01_Report.pdf and 03_AI_Evidence.pdf from the documents in docs/.
// Dev tool for the submission files only (needs pandoc and Google Chrome, see README). Nothing is typed by hand here:
// the report is the documents in a fixed order; the AI evidence is the saved prompts and answers, verbatim, next to the evaluations.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const outDir = path.resolve(process.argv[2] || path.join(ROOT, '..', 'SUBMIT_PDFS'));
fs.mkdirSync(outDir, { recursive: true });

const read = (p) => fs.readFileSync(p, 'utf8');
const BREAK = '\n\n<div class="pagebreak"></div>\n\n';

// A code fence that is longer than any run of backticks inside the text, so the text is shown exactly as saved.
function fenced(text) {
  const longest = Math.max(0, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  const fence = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}text\n${text.replace(/\n$/, '')}\n${fence}`;
}

function toPdf(mdFile, pdfName, title) {
  const out = path.join(outDir, pdfName);
  execFileSync('node', [path.join(__dirname, 'md2pdf.cjs'), mdFile, out, title], { stdio: 'inherit', cwd: ROOT });
  return out;
}

// ------------------------------------------------------------ 01_Report.pdf
const REPORT_PARTS = [
  '00_cover.md',
  '01_requirements.md',
  '02_content_privacy_ethics.md',
  '03_design.md',
  '04_test_plan.md',
  '06_traceability.md',
  '09_manual_test_protocol.md',
  '07_security_review.md',
  '05_reuse_licences.md',
  '08_deployment.md',
  '11_reflection.md',
  '10_glossary.md',
];
function buildReport() {
  const missing = REPORT_PARTS.filter((f) => !fs.existsSync(path.join(DOCS, f)));
  if (missing.length) throw new Error(`report parts missing: ${missing.join(', ')}`);
  const md = REPORT_PARTS.map((f) => read(path.join(DOCS, f)).trim()).join(BREAK) + '\n';
  const mdFile = path.join(DOCS, '_report_build.md');   // inside docs/ so that relative image paths work; git-ignored
  fs.writeFileSync(mdFile, md);
  try { return toPdf(mdFile, '01_Report.pdf', 'TSIS #01 Report — Kanat Bizhan'); } finally { fs.unlinkSync(mdFile); }
}

// ------------------------------------------------------------ 03_AI_Evidence.pdf
const EXCHANGES = [1, 2, 3, 4, 5, 6, 7];
function buildEvidence() {
  const raw = path.join(DOCS, 'ai', 'raw');
  const parts = [read(path.join(DOCS, 'ai', '00_ai_use_record.md')).trim()];
  for (const n of EXCHANGES) {
    const id = String(n).padStart(2, '0');
    const evalFile = path.join(DOCS, 'ai', `${id}_evaluation.md`);
    const evaluation = read(evalFile).trim();
    const title = evaluation.split('\n')[0].replace(/^#\s*/, '');
    const sentFile = path.join(raw, `${id}_prompt_sent_at.txt`);
    const sent = fs.existsSync(sentFile) ? read(sentFile).trim() : 'not recorded';
    const chunks = [
      `# ${title}`,
      `Files in the repository: \`docs/ai/raw/${id}_prompt.txt\`, \`docs/ai/raw/${id}_response.txt\`, \`docs/ai/${id}_evaluation.md\`. Prompt sent: ${sent}.`,
      '## A. The exact prompt',
      fenced(read(path.join(raw, `${id}_prompt.txt`))),
      '## B. The complete response',
      fenced(read(path.join(raw, `${id}_response.txt`))),
      '## C. My evaluation',
      evaluation.split('\n').slice(1).join('\n').replace(/^#{2,5} /gm, (m) => `#${m}`).trim(),
    ];
    if (n === 2) {
      chunks.push('### First output, fingerprint', 'SHA-256 of every file of the first output (git tag `first-ai-output`):', fenced(read(path.join(raw, '02_first_output_sha256.txt'))));
    }
    parts.push(chunks.join('\n\n'));
  }
  const md = parts.join(BREAK) + '\n';
  const mdFile = path.join(DOCS, '_evidence_build.md');
  fs.writeFileSync(mdFile, md);
  try { return toPdf(mdFile, '03_AI_Evidence.pdf', 'TSIS #01 AI evidence — Kanat Bizhan'); } finally { fs.unlinkSync(mdFile); }
}

const which = process.argv[3] || 'all';
if (which === 'all' || which === 'report') console.log(buildReport());
if (which === 'all' || which === 'evidence') console.log(buildEvidence());

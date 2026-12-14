// Run every T-GUIDE case and write the results case by case:
//   node tools/guide_report.mjs [OUTDIR]     writes OUTDIR/guide_results.md and guide_results.json
// (default OUTDIR: build/guide). Used by tools/retest.py and for the test report.
// (c) 2026 Law Sir.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CASES } from '../tests/guide/guide_cases.js';
import { runCase } from '../tests/guide/runner.js';

const ROOT = new URL('..', import.meta.url).pathname;
const out = resolve(process.argv[2] || resolve(ROOT, 'build/guide'));
mkdirSync(out, { recursive: true });
const K = JSON.parse(readFileSync(resolve(ROOT, 'tests/guide/known_defects.json'), 'utf8'));
const ver = (readFileSync(resolve(ROOT, 'praccalc_fin/version.py'), 'utf8').match(/VERSION\s*=\s*"([^"]+)"/) || [])[1];

const rows = [];
let stepsRun = 0, stepsOk = 0, ansTotal = 0, ansOk = 0;
for (const c of CASES) {
  if (c.kind === 'na') { rows.push({ id: c.id, kind: c.kind, page: c.page, title: c.title, result: 'n/a', note: c.note }); continue; }
  const r = runCase(c);
  stepsRun += r.steps.length; stepsOk += r.steps.filter((s) => s.ok).length;
  let answers = null;
  if (c.answers) {
    const list = c.answers === 'all' ? r.steps : c.answers.map((a) => r.steps.find((s) => s.expect === a) || { expect: a, ok: false });
    answers = { total: list.length, ok: list.filter((s) => s.ok).length, missed: list.filter((s) => !s.ok).map((s) => s.expect) };
    ansTotal += answers.total; ansOk += answers.ok;
  }
  rows.push({
    id: c.id, kind: c.kind, page: c.page, title: c.title, result: r.ok ? 'pass' : (K.cases[c.id] ? 'known defect' : 'FAIL'),
    defects: K.cases[c.id] || c.defect || '', steps: `${r.steps.filter((s) => s.ok).length}/${r.steps.length}`, answers,
    failed: r.steps.filter((s) => !s.ok).map((s) => ({ keys: s.keys.length > 70 ? s.keys.slice(0, 67) + '...' : s.keys, expected: s.expect,
      shown: (s.shown.label ? s.shown.label + '=' : '') + s.shown.value + (s.error ? ` (${s.error})` : '') })),
    decReapplied: r.decReapplied, erratum: c.erratum || '',
  });
}
const by = (k) => rows.filter((r) => r.kind === k);
const count = (list, res) => list.filter((r) => r.result === res).length;
const summary = {
  version: ver, cases: rows.length, steps: { run: stepsRun, ok: stepsOk }, answers: { total: ansTotal, ok: ansOk },
  examples: { total: by('example').length, pass: count(by('example'), 'pass'), known: count(by('example'), 'known defect'), fail: count(by('example'), 'FAIL') },
  features: { total: by('feature').length, pass: count(by('feature'), 'pass'), known: count(by('feature'), 'known defect'), fail: count(by('feature'), 'FAIL') },
  workarounds: { total: by('workaround').length, pass: count(by('workaround'), 'pass') }, na: by('na').length,
};
writeFileSync(resolve(out, 'guide_results.json'), JSON.stringify({ summary, defects: K.defects, rows }, null, 2));

const md = [`# T-GUIDE results - PracCalc Financial ${ver}`, '',
  `Cases: ${summary.cases} (${summary.examples.total} worked examples, ${summary.features.total} features, ${summary.workarounds.total} workarounds, ${summary.na} not applicable).`,
  `Displayed values checked: ${stepsOk} of ${stepsRun} as printed in the guidebook. Guidebook answers: ${ansOk} of ${ansTotal}.`, '',
  '| Case | Page | What | Result | Steps as printed | Answers | Defects |', '|---|---|---|---|---|---|---|'];
for (const r of rows) {
  const a = r.answers ? `${r.answers.ok}/${r.answers.total}` : '';
  md.push(`| ${r.id} | ${r.page} | ${r.title} | ${r.result} | ${r.steps || ''} | ${a} | ${r.defects || ''} |`);
}
md.push('', '## Steps that differ from the guidebook', '');
for (const r of rows.filter((x) => x.failed && x.failed.length)) {
  md.push(`**${r.id}** ${r.title}`);
  for (const f of r.failed) md.push(`- \`${f.keys}\`: guidebook \`${f.expected}\`, app \`${f.shown}\``);
  md.push('');
}
writeFileSync(resolve(out, 'guide_results.md'), md.join('\n') + '\n');
console.log(JSON.stringify(summary));

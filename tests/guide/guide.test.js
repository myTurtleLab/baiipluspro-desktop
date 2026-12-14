// T-GUIDE: every worked example and described feature of the BA II PLUS PROFESSIONAL Guidebook
// (tests/guide/guide_cases.js), pressed key by key on a fresh calculator; each displayed value is
// compared with the guidebook (tests/guide/runner.js). Cases that fail because of a known, recorded
// defect are run as "todo" with the defect number (tests/guide/known_defects.json), so they show in
// every run without stopping the suite; a known case that starts passing is reported as well.
// (c) 2026 Law Sir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CASES } from './guide_cases.js';
import { runCase, describeFailures } from './runner.js';

const KNOWN = JSON.parse(readFileSync(new URL('./known_defects.json', import.meta.url), 'utf8')).cases;

test('T-GUIDE data: ids unique, every runnable case has steps and a page', () => {
  const ids = CASES.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of CASES) {
    assert.ok(c.page > 0 && c.page <= 112, c.id);
    if (c.kind !== 'na') assert.ok(Array.isArray(c.steps) && c.steps.length, c.id);
  }
});

for (const c of CASES) {
  const name = `${c.id} [${c.kind}] p.${c.page} ${c.title}`;
  if (c.kind === 'na') { test(name, { skip: c.note }, () => {}); continue; }
  const known = KNOWN[c.id];
  test(name, known ? { todo: known } : {}, () => {
    const r = runCase(c);
    assert.ok(r.ok, `${c.id}: steps not as in the guidebook\n${describeFailures(r)}`);
  });
}

// Checks for the journey and the passport: node tests/run.mjs
// The fixtures were made by the apps' own engines (eCTD Dossier Builder, Variations Classifier,
// Labelling Workbench, CDM console, SDTM trainer) and their passport-record tests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STEPS } from '../journey.js';
import { readHandoffFile, verifyRecord, passportCode } from '../verify.js';

const F = new URL('./fixtures/', import.meta.url);
const file = (n) => new File([readFileSync(new URL(n, F))], n);
const json = (n) => JSON.parse(readFileSync(new URL(n, F), 'utf8'));
let n = 0;

const journey = [['ib', 'ib-handoff.json', true], ['ib', 'ib-handoff-ed3.json', false], ['ib', 'hrp301-protocol-handoff.json', false], ['ind', 'ind.ectd-project.json', true], ['ind', 'nda.ectd-project.json', false], ['protocol', 'hrp301-protocol-handoff.json', true], ['protocol', 'hrp301-protocol-handoff-start.json', false], ['protocol', 'hrp301-protocol-handoff-example.json', false], ['protocol', 'ind.ectd-project.json', false], ['consent', 'pll-handoff.json', true], ['consent', 'pll-handoff-start.json', false], ['consent', 'pll-handoff-example.json', false], ['consent', 'hrp301-protocol-handoff.json', false],
  ['cdm', 'cdm-hrp301-locked.json', true], ['cdm', 'cdm-hrp301-soft.json', false], ['cdm', 'cdm-hlv-locked.json', false],
  ['sdtm', 'hrp301_sdtm_handoff.zip', true], ['sdtm', 'pkx_sdtm_handoff.zip', false], ['tlf', 'hrp301_analysis_package.zip', true], ['tlf', 'glv_analysis_package.zip', false], ['tlf', 'hrp301_sdtm_handoff.zip', false], ['csr', 'csr-handoff.json', true], ['csr', 'csr-handoff-start.json', false], ['csr', 'pll-handoff.json', false], ['lay', 'pll-handoff.json', true], ['lay', 'pll-handoff-start.json', false], ['lay', 'pll-handoff-example.json', false],
  ['module2', 'module2-handoff.json', true], ['module2', 'module2-handoff-start.json', false], ['module2', 'module2-handoff-reference.json', false], ['module2', 'nda.ectd-project.json', false],
  ['nda', 'nda.ectd-project.json', true], ['nda', 'ind.ectd-project.json', false],
  ['cmc', 'change-package-us.json', true], ['label', 'labelling-package-ccds4-us.json', true], ['label', 'labelling-package-us.json', false], ['label', 'change-package-us.json', false],
  ['lifecycle', 'lifecycle.ectd-project.json', true], ['lifecycle', 'nda.ectd-project.json', false],
  ['psur', 'psur-report.json', true], ['psur', 'psur-report-unsigned.json', false], ['psur', 'dsur-report.json', false], ['psur', 'rgn-handoff.json', false],
  ['publish', 'rgn-handoff.json', true], ['publish', 'rgn-handoff-start.json', false], ['publish', 'csr-handoff.json', false]];
for (const [id, f, want] of journey) {
  const { json: j } = await readHandoffFile(file(f));
  const r = STEPS.find((s) => s.id === id).check(j);
  assert.equal(r.ok, want, `${id} ${f}: ${r.problems.join(' | ')}`); n++;
}

// File the NDA needs step 9 (Module 2) checked first, when the journey is known.
{ const { json: j } = await readHandoffFile(file('nda.ectd-project.json')); const nda = STEPS.find((s) => s.id === 'nda');
  assert.equal(nda.check(j, { module2: { ok: true } }).ok, true); assert.equal(nda.check(j, {}).ok, false); n += 2; }
assert.equal(STEPS.length, 16); assert.equal(STEPS.findIndex((s) => s.id === 'module2'), 9); assert.equal(STEPS.findIndex((s) => s.id === 'ib'), 8); n += 2;
for (const [f, complete] of [['arp.json', true], ['arp-partial.json', false], ['aro.json', true], ['aro-partial.json', false], ['m2.json', true], ['m2-partial.json', false], ['ectd.json', true], ['vc-unmet.json', false], ['lw-eu.json', true], ['cdm.json', true], ['sdtm.json', true], ['edc.json', true], ['mct.json', true], ['tlf.json', true], ['pb.json', true], ['ibw.json', true], ['pl.json', true], ['cs.json', true], ['cs-partial.json', false], ['rgn.json', true], ['rgn-partial.json', false]]) {
  const r = json(f);
  const v = await verifyRecord(r);
  assert.equal(v.ok, true, f); assert.equal(v.complete, complete, f);
  assert.equal((await verifyRecord({ ...r, name: 'Someone Else' })).ok, false, `${f} edited name`);
  assert.equal((await verifyRecord({ ...r, issued: '2020-01-01' })).ok, false, `${f} edited date`);
  n += 4;
}
assert.equal((await verifyRecord({ kind: 'other' })).ok, false); n++;
assert.equal(await passportCode('Asha Rao', ['B', 'A']), await passportCode(' asha rao', ['A', 'B'])); n++;
// The case chain: one signal through five apps.
{
  const { checkChain, linkOf } = await import('../chain.js');
  const all = Object.fromEntries(['intake', 'signals', 'report', 'label', 'ectd'].map((k) => [k, json(`chain-${k}.json`)]));
  for (const [k, j] of Object.entries(all)) { assert.equal(linkOf(j), k); n++; }
  let r = checkChain(all);
  assert.equal(r.complete, true, JSON.stringify(Object.values(r.links).flatMap((x) => x?.problems ?? []))); assert.equal(r.term, 'Pulmonary embolism'); n += 2;
  const { intake: _i, ...noIntake } = all;
  assert.equal(checkChain(noIntake).complete, true); n++;
  r = checkChain({ ...all, label: json('labelling-package-ccds4-us.json') });
  assert.equal(r.complete, false); assert.match(r.links.label.problems.join(' '), /not about "Pulmonary embolism"/); n += 2;
  r = checkChain({ ...all, report: { ...all.report, signals: [{ ...all.report.signals[0], from: 'register' }] } });
  assert.equal(r.links.report.ok, false); n++;
  r = checkChain({ ...all, report: { ...all.report, review: { ...all.report.review, stage: 'in review' } } });
  assert.equal(r.complete, false); n++;
  r = checkChain({ ...all, ectd: json('lifecycle.ectd-project.json') });
  assert.equal(r.links.ectd.ok, false); n++;
  assert.equal(checkChain({ ...all, signals: { ...all.signals, signals: all.signals.signals.slice(0, 1) } }).links.signals.ok, false); n++;
  const rs = all.report.signals[0];
  r = checkChain({ ...all, report: { ...all.report, signals: [{ ...rs, cases: rs.cases.slice(1) }] } });
  assert.equal(r.links.report.ok, false); assert.match(r.links.report.problems.join(' '), /not the ones/); n += 2;
  r = checkChain({ ...all, report: { ...all.report, signals: [{ ...rs, casesFound: 9 }] } });
  assert.match(r.links.report.problems.join(' '), /not found in the planner/); n++;
  r = checkChain({ ...all, signals: { ...all.signals, signals: all.signals.signals.map((x) => ({ ...x, cases: undefined })) } });
  assert.equal(r.links.signals.ok, false); n++;
  r = checkChain({ ...all, report: { ...all.report, signals: [{ ...rs, from: 'register', id: 'SIG-OST-VTE' }, rs] } });
  assert.equal(r.links.report.ok, true); n++;
}
console.log(`${n} checks passed`);

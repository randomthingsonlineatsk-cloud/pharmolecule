// The case chain: one safety signal for Ostrevia (lumiravostat) followed through five apps, checked
// from the files each app hands to the next. The thread is the product and the signal's term:
//   1. PV Intake & Triage Console: the signal file it sends to labelling (pv-app/labelling-signal), optional
//   2. Signal Detection Lab: the signals file (signal-lab/signals) with the signal validated
//   3. Aggregate Report Planner: the PBRER or EU PSUR report file that evaluates it, signed off
//   4. Labelling Workbench: the labelling package for the change it led to
//   5. eCTD Dossier Builder: the project with the PSUR and the labelling change published
// Everything is fictional and for training.

const INN = 'lumiravostat', PRODUCT = 'nce-tablet';
const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const has = (text, term) => !!term && norm(text).includes(norm(term));

export const LINKS = [
  { id: 'intake', title: 'The signal leaves intake', app: 'PV Intake & Triage Console', file: 'Labelling signal file (.json), optional', optional: true },
  { id: 'signals', title: 'The signal is validated', app: 'Signal Detection Lab', file: 'Signals file for the Aggregate Report Planner (.json)' },
  { id: 'report', title: 'The PSUR evaluates it', app: 'Aggregate Report Planner', file: 'Report file (.json)' },
  { id: 'label', title: 'The label changes', app: 'Labelling Workbench', file: 'Labelling package (.json)' },
  { id: 'ectd', title: 'Both go into the dossier', app: 'eCTD Dossier Builder', file: 'eCTD project file (.json)' },
];

/** Which link a file belongs to, from its kind or format. */
export function linkOf(j) {
  if (j?.kind === 'pv-app/labelling-signal') return 'intake';
  if (j?.format === 'signal-lab/signals') return 'signals';
  if (j?.format === 'aggregate-planner/report') return 'report';
  if (j?.kind === 'labelling-workbench/labelling-package') return 'label';
  if (j?.kind === 'ectd-dossier-builder/project') return 'ectd';
  return null;
}

const out = () => ({ ok: true, found: [], problems: [] });
const need = (r, c, p) => { if (!c) { r.ok = false; r.problems.push(p); } return !!c; };
const published = (s) => s && s.status === 'published' && (s.leaves ?? []).length > 0 && s.publishSummary?.verdict?.level !== 'reject';

/** Check the files together. `files` maps link ids to parsed JSON. */
export function checkChain(files) {
  const res = Object.fromEntries(LINKS.map((l) => [l.id, null]));
  const { intake, signals, report, label, ectd } = files;

  // The term: from the intake file if given, otherwise the validated signal the report evaluates.
  const validated = (signals?.signals ?? []).filter((s) => s.validation?.decision === 'validated');
  let term = intake?.signal?.title ?? null;
  if (!term && report) term = (report.signals ?? []).find((s) => validated.some((v) => norm(v.term) === norm(s.term)))?.term ?? null;
  if (!term) term = validated[0]?.term ?? null;
  const sig = validated.find((s) => norm(s.term) === norm(term));
  const validatedOn = sig?.validation?.date ?? null;

  if (intake) {
    const r = out();
    need(r, norm(intake.product?.inn) === INN, `The signal file is for ${intake.product?.inn ?? 'another product'}; the chain follows Ostrevia (lumiravostat).`);
    need(r, /PV Intake/i.test(intake.app?.name ?? ''), `This signal file was made by ${intake.app?.name ?? 'another app'}; for the first link, export it from the PV Intake & Triage Console.`);
    r.found.push(`Signal: ${intake.signal?.title ?? '—'} (${intake.signal?.kind ?? '—'}), validated ${intake.signal?.validatedOn ?? '—'}`);
    res.intake = r;
  }
  if (signals) {
    const r = out();
    need(r, norm(signals.product?.inn) === INN, `The signals file is for ${signals.product?.brand ?? 'another product'}; use Ostrevia.`);
    if (need(r, sig, term ? `The Signal Detection Lab file has no validated signal "${term}".` : 'The Signal Detection Lab file has no validated signal.')) {
      r.found.push(`${sig.term}: ${sig.status}, validated ${validatedOn ?? '—'}${sig.outcome ? `, outcome ${sig.outcome}` : ''}`);
      if (need(r, Array.isArray(sig.cases) && sig.cases.length, `"${sig.term}" lists no cases. Download the signals file again from the Signal Detection Lab (it now lists each signal's cases).`)) r.found.push(`${sig.cases.length} case(s): ${sig.cases.slice(0, 4).join(', ')}${sig.cases.length > 4 ? '…' : ''}`);
    }
    res.signals = r;
  }
  let dlp = null;
  if (report) {
    const r = out();
    need(r, norm(report.product?.inn) === INN, `The report is for ${report.product?.brand ?? 'another product'}; use Ostrevia.`);
    need(r, report.report?.type === 'PBRER', `This is a ${report.report?.kind ?? 'different report'}; the signal is evaluated in a PBRER or an EU PSUR.`);
    dlp = report.report?.dataLockPoint ?? null;
    const matches = (report.signals ?? []).filter((x) => norm(x.term) === norm(term));
    const s = matches.find((x) => x.from === 'signal-lab') ?? matches[0];
    if (need(r, s, term ? `The report does not include the signal "${term}". Import the Signal Detection Lab file in the PBRER's signals panel.` : 'The report lists no signals.')) {
      need(r, s.from === 'signal-lab', `"${s.term}" is in the report from its own register, not from the Signal Detection Lab file. Import that file so the two agree.`);
      need(r, s.evaluated, `"${s.term}" has no evaluation in the report.`);
      if (s.from === 'signal-lab' && Array.isArray(sig?.cases)) {
        const same = Array.isArray(s.cases) && s.cases.length === sig.cases.length && s.cases.every((id) => sig.cases.includes(id));
        if (need(r, same, `The report's cases for "${s.term}" are not the ones the Signal Detection Lab file lists. Import that same file into the report.`))
          need(r, s.casesFound === s.cases.length, `${s.cases.length - (s.casesFound ?? 0)} of the ${s.cases.length} cases were not found in the planner's database: the two apps should hold the same cases.`);
        if (same && s.casesFound === s.cases.length) r.found.push(`The same ${s.cases.length} case(s) as the Signal Detection Lab, each confirmed in the planner's database`);
      }
      if (validatedOn && dlp) need(r, validatedOn <= dlp, `The signal was validated on ${validatedOn}, after this report's data lock point (${dlp}); it belongs in the next report.`);
    }
    need(r, (report.findings?.high ?? 1) === 0, `${report.findings?.high} high finding(s) are still open in the report.`);
    need(r, report.review?.stage === 'signed off', 'The report is not signed off yet.');
    r.found.push(`${report.report?.kind} · ${report.report?.start} to ${dlp}`, report.review?.signoff ? `Signed off by ${report.review.signoff.by} (${report.review.signoff.role}) on ${report.review.signoff.date}` : `Review stage: ${report.review?.stage ?? 'none'}`);
    res.report = r;
  }
  if (label) {
    const r = out();
    need(r, label.product?.ectdProductId === PRODUCT || norm(label.product?.inn) === INN, `The package is for ${label.product?.brandName ?? 'another product'}; use Ostrevia.`);
    const d = label.submission?.description ?? '';
    need(r, has(d, term), `The labelling change ("${d}") is not about "${term ?? 'the signal'}". Start the change request from the signal file (Changes, Fill from a signal file).`);
    if (validatedOn) need(r, (label.createdAt ?? '').slice(0, 10) >= validatedOn, `The package (${(label.createdAt ?? '').slice(0, 10)}) is older than the signal's validation (${validatedOn}).`);
    r.found.push(`${label.region} · ${d}`, `${(label.documents ?? []).length} document(s)`);
    res.label = r;
  }
  if (ectd) {
    const r = out(), p = ectd.project ?? {};
    need(r, p.productId === PRODUCT, 'This is not an Ostrevia project.');
    const seqs = p.sequences ?? [];
    const lab = seqs.find((s) => s.labellingPackage && has(s.description, term));
    const agg = seqs.find((s) => s.aggregateReport && (!dlp || s.aggregateReport.period?.dataLockPoint === dlp));
    if (need(r, lab, `No sequence holds the labelling change for "${term ?? 'the signal'}". Import the labelling package on the Sequences tab.`)) need(r, published(lab), `The labelling sequence ${lab.number} is not published cleanly yet.`);
    if (need(r, agg, dlp ? `No sequence holds the periodic report with DLP ${dlp}. Import the report file on the Sequences tab.` : 'No sequence holds a periodic report.')) need(r, published(agg), `The periodic report sequence ${agg.number} is not published cleanly yet.`);
    r.found.push(...[lab, agg].filter(Boolean).map((s) => `Sequence ${s.number}: ${s.description ?? s.submissionType} (${s.status})`));
    res.ectd = r;
  }
  const required = LINKS.filter((l) => !l.optional).map((l) => l.id);
  const complete = required.every((id) => res[id]?.ok) && (!res.intake || res.intake.ok);
  return { term, links: res, complete };
}

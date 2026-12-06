// One Product, Whole Lifecycle: Ostrevia (lumiravostat) film-coated tablets, Halcyon Ridge
// Pharmaceuticals, from the IND to a post-approval safety label update. Each step names the app,
// what to do there and the hand-off file it produces; the page reads that file and checks it.
// The trial steps use HRP-301 (VERDANT-1), the Ostrevia phase 3 trial: its protocol written in the
// Protocol Builder, its consent form written in the Plain Language Lab from that protocol, its database locked in the CDM console, then mapped in the SDTM trainer from that same locked file;
// after the analysis, the clinical study report is written in the CSR & Narrative Studio and the lay summary of results
// from the same results (the TLF Programming Lab's file or the Studio's lay results). Keep the checks in step.

const GH = 'https://randomthingsonlineatsk-cloud.github.io/';
const OSTREVIA = 'nce-tablet';

const res = () => ({ ok: true, found: [], problems: [] });
const need = (r, cond, problem) => { if (!cond) { r.ok = false; r.problems.push(problem); } return !!cond; };
const ectdProject = (r, j) => {
  need(r, j?.kind === 'ectd-dossier-builder/project' && j.project, 'This is not an eCTD Dossier Builder project file. Export it from the project’s menu (Export project file).');
  return j?.project ?? null;
};
const seqLine = (s) => `Sequence ${s.number}: ${s.description || s.submissionType}${s.status === 'published' ? ' (published)' : ' (draft)'}${s.leaves ? `, ${s.leaves.length} document${s.leaves.length === 1 ? '' : 's'}` : ''}`;
// A sequence counts once it is published with documents in it and the validator did not predict
// a technical rejection when it was published.
const sent = (r, s, what) => {
  if (!need(r, s, `${what} is missing.`)) return false;
  return need(r, s.status === 'published', `${what} (sequence ${s.number}) is not published yet.`)
    && need(r, (s.leaves ?? []).length > 0, `${what} (sequence ${s.number}) has no documents.`)
    && need(r, s.publishSummary?.verdict?.level !== 'reject', `${what} (sequence ${s.number}) was published with findings that would cause a technical rejection. Fix them in a new sequence.`);
};

export const STEPS = [
  {
    id: 'ind', phase: 'Before the first patient', title: 'File the IND', app: 'eCTD Dossier Builder', url: GH + 'ectd-dossier-builder/',
    story: 'Halcyon Ridge wants to start its first-in-human study of lumiravostat in the United States. Regulatory operations builds the initial IND as eCTD sequence 0000: Forms FDA 1571, 1572 and 3674, the cover letter, the investigator’s brochure and the phase 1 protocol.',
    todo: ['Create a project: product Ostrevia (lumiravostat), “US — initial IND (first-in-human)”.', 'Build sequence 0000, clear the validator and publish it.', 'Export the project file (Settings tab, or Export on the home page).'],
    file: 'eCTD project file (.json)',
    check(j) {
      const r = res(); const p = ectdProject(r, j); if (!p) return r;
      need(r, p.productId === OSTREVIA, `This project is for a different product (${p.productId}). Use Ostrevia.`);
      need(r, p.region === 'US' && p.appType === 'ind', 'This project is not a US IND. Choose “US — initial IND (first-in-human)” when you create it.');
      const s0 = (p.sequences ?? []).find((s) => s.number === '0000');
      sent(r, s0, 'The initial IND');
      if (s0) r.found.push(seqLine(s0));
      r.found.push(`Project “${p.name}”, ${p.region} ${String(p.appType).toUpperCase()}`);
      return r;
    },
  },
  {
    id: 'protocol', phase: 'Before the first patient', title: 'Write the phase 3 protocol', app: 'Protocol Builder', url: GH + 'protocol-builder/',
    story: 'Before VERDANT-1 (HRP-301) can start, medical writing finishes its protocol in the ICH M11 structure. The draft is missing the estimand strategies, part of the schedule of activities and the multiplicity section, and two numbers disagree between the synopsis and the body. The finished protocol goes to the database build as CDISC USDM v4 data.',
    todo: ['On the Protocol Builder home page, choose “Start the VERDANT-1 protocol”.', 'Complete the estimands, the schedule and the statistics, and clear the consistency checks: no high findings and at most two medium.', 'On the Export page, download the hand-off for the Ostrevia lifecycle journey.'],
    file: 'Protocol hand-off (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'protocol-builder-handoff', 'This is not a Protocol Builder hand-off. Download it from the Export page (Hand-off for the Ostrevia lifecycle journey).')) return r;
      need(r, j.protocol?.id === 'HRP-301', `This protocol is ${j.protocol?.id}. The Ostrevia phase 3 trial is HRP-301 (VERDANT-1): start it from the home page.`);
      need(r, j.protocol?.source !== 'example', 'This is the app’s worked example, not your protocol. Start “the VERDANT-1 protocol” on the home page and finish it.');
      need(r, (j.consistency?.highOpen ?? 1) === 0, `${j.consistency?.highOpen} high consistency finding(s) left. High findings must be fixed, not justified.`);
      need(r, (j.consistency?.medium ?? 3) <= 2, `${j.consistency?.medium} medium findings are open; fix or justify all but two.`);
      need(r, (j.usdm?.errors ?? 1) === 0, `The USDM export has ${j.usdm?.errors} error(s).`);
      const gaps = (j.estimands ?? []).filter((e) => !e.summary || (e.strategies ?? []).some((x) => /\(none\)$/.test(x)));
      need(r, (j.estimands ?? []).length > 0 && gaps.length === 0, `Estimands without a strategy or summary: ${gaps.map((e) => e.id).join(', ') || 'none defined'}.`);
      r.found.push(`Protocol ${j.protocol?.id} version ${j.protocol?.version ?? ''}, project “${j.protocol?.project ?? ''}”`, `Consistency checks: ${j.consistency?.high ?? '?'} high, ${j.consistency?.medium ?? '?'} medium, ${j.consistency?.low ?? '?'} low (${j.consistency?.justified ?? 0} justified)`, `${(j.estimands ?? []).length} estimands; USDM ${j.usdm?.version ?? ''}: ${j.usdm?.errors ?? '?'} errors, ${j.usdm?.warnings ?? '?'} warnings`);
      return r;
    },
  },
  {
    id: 'consent', phase: 'Before the first patient', title: 'Write the consent form people can read', app: 'Plain Language Lab', url: GH + 'plain-language-lab/',
    story: 'The ethics committees in Canada, Germany, India and the United States will not approve VERDANT-1 without a consent form that people can understand. The draft generated from the protocol is in protocol language, reads above school grade 9 and leaves the alternatives, the payments and the injury cover unwritten. It must meet ICH E6(R3), 21 CFR 50.25 (with the key information first), EU CTR Article 29 and India’s NDCT Rules.',
    todo: ['In the Protocol Builder, Export page, download the project file of your VERDANT-1 protocol from step 2.', 'In the Plain Language Lab, “Open a file…” on the home page and choose it: the consent form is drafted from your protocol.', 'In Consent and assent, rewrite the form until every required element is present, no section is left to write, and the form and its key information read at grade 8 or below.', 'On the Export page, download the hand-off for the Ostrevia lifecycle journey.'],
    file: 'Plain Language Lab hand-off (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'plain-language-lab-handoff', 'This is not a Plain Language Lab hand-off. Download it from the Export page (Hand-off for the Ostrevia lifecycle journey).')) return r;
      need(r, j.study?.id === 'HRP-301', `This study is ${j.study?.id}. Open your VERDANT-1 (HRP-301) protocol file from the Protocol Builder.`);
      need(r, j.study?.origin === 'protocol-builder', j.study?.origin === 'example' ? 'This is the app’s worked example. Open your own Protocol Builder project file from step 2, so the consent form is drafted from your protocol.' : 'This hand-off comes from a mission, not your protocol. Open your own Protocol Builder project file from step 2.');
      const c = j.consent ?? {};
      need(r, (c.elements?.missing ?? [1]).length === 0, `Required elements missing: ${(c.elements?.missing ?? []).join(', ')}.`);
      need(r, (c.gaps ?? []).length === 0, `Sections still to write: ${(c.gaps ?? []).join(', ')}.`);
      need(r, c.keyFirst === true, 'The key information must be the first section (21 CFR 50.20(a)(5)).');
      need(r, typeof c.grade === 'number' && c.grade <= (c.target ?? 8), `The form reads at grade ${c.grade}; the target is ${c.target ?? 8} or below.`);
      need(r, typeof c.keyGrade === 'number' && c.keyGrade <= (c.target ?? 8), `The key information reads at grade ${c.keyGrade}; the target is ${c.target ?? 8} or below.`);
      r.found.push(`${j.study?.acronym ?? ''} (${j.study?.id}) consent form version ${c.version ?? ''}, regions ${(c.regions ?? []).join(', ')}`, `Required elements: ${(c.elements?.total ?? 0) - (c.elements?.missing ?? []).length} of ${c.elements?.total ?? '?'} present`, `Reading level: grade ${c.grade} (key information ${c.keyGrade}, ${c.keyWords} words)`, `India: audio-video recording of consent ${c.india?.recording === 'not required' ? 'not required for these participants' : `required (${c.india?.recording})`}`);
      return r;
    },
  },
  {
    id: 'cdm', phase: 'During the trial', title: 'Clean and lock the trial database', app: 'CDM Query & Edit-Check Console', url: GH + 'cdm-query-console/',
    story: 'VERDANT-1 (protocol HRP-301) runs at four sites. Data management answers the edit checks, works the queries with the sites, codes the adverse events and medications, reconciles the SAEs and the central laboratory and IRT transfers, classifies the deviations, and locks the database once every casebook is signed.',
    todo: ['Start mission M20 “Lock the Ostrevia trial” (Missions tab), or a new HRP-301 project on the Project tab and run the whole study yourself.', 'Finish what is left and hard-lock the database with the lead data manager’s and the sponsor’s signatures.', 'Export the project file from the Project tab.'],
    file: 'CDM console project file (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'cdm-query-console-project' && j.project, 'This is not a CDM Query & Edit-Check Console project file. Export one from the console’s Project tab.')) return r;
      const p = j.project;
      need(r, p.study === 'HRP-301', `This project is study ${p.study ?? 'HLV-204-201'}. The Ostrevia trial is HRP-301 (VERDANT-1): start mission M20 or a new HRP-301 project.`);
      need(r, p.lock?.status === 'hard', `The database is not hard-locked (status: ${p.lock?.status ?? 'open'}). Lock it on the Lock tab.`);
      const open = (p.queries ?? []).filter((q) => q.status === 'open' || q.status === 'answered').length;
      need(r, open === 0, `${open} queries are still open or answered.`);
      r.found.push(`Study ${p.study ?? 'HLV-204-201'}, project “${p.name}”`, `Database lock: ${p.lock?.status ?? 'open'}`, `${(p.queries ?? []).length} queries raised, ${open} still open`);
      return r;
    },
  },
  {
    id: 'sdtm', phase: 'During the trial', title: 'Map the locked data to SDTM', app: 'SDTM Mapping Trainer', url: GH + 'sdtm-mapping-trainer/',
    story: 'The locked VERDANT-1 database goes to the standards team, with the IRT’s unblinded list and the central laboratory’s final transfer. They map it to CDISC SDTM, write define.xml, clear the conformance rules and hand the package on. The same datasets go into Module 5 of the NDA.',
    todo: ['On the Project tab, “Import a CDM Console study” and choose the file from step 4: it opens an HRP-301 project on your own locked data.', 'Map the domains (missions S45 to S47 score them) and run validation until nothing must be fixed; explain what remains.', 'Download the hand-off zip from the Datasets tab.'],
    file: 'SDTM hand-off (.zip, or its handoff.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'sdtm-trainer-handoff', 'This is not an SDTM Mapping Trainer hand-off. Download it from the Datasets tab (Hand-off to the TLF Programming Lab).')) return r;
      need(r, j.study?.id === 'HRP-301', `This package is study ${j.study?.id}. Import your locked HRP-301 project file from step 4 into the trainer.`);
      if (j.study?.id === 'HRP-301') need(r, j.study?.source?.kind === 'learner', 'This package was made from the trainer’s copy of the database, not your own locked file from step 4. Import your project file on the Project tab and build the package again.');
      if (j.study?.source) need(r, j.study.source.lock === 'hard', `The database it was made from is not hard-locked (${j.study.source.lock}).`);
      const names = (j.datasets ?? []).map((d) => d.name);
      need(r, names.includes('DM'), 'The package has no DM dataset.');
      need(r, j.validation?.mustFix === 0, `${j.validation?.mustFix} issue(s) must still be fixed before hand-off.`);
      const unexplained = (j.validation?.issues ?? []).filter((i) => i.status === 'Open').length;
      need(r, unexplained === 0, `${unexplained} issue(s) have no explanation yet. Explain each one in the trainer (it goes in the reviewer’s guide).`);
      r.found.push(`Study ${j.study?.id}${j.study?.source?.kind === 'learner' ? ` from your locked database (“${j.study.source.name}”)` : ''}: ${names.length} datasets (${names.slice(0, 9).join(', ')}${names.length > 9 ? ', …' : ''})`, `${j.standards?.model ?? ''} · ${j.standards?.define ?? ''}`.trim(), `Validation: ${j.validation?.mustFix ?? '?'} must-fix, ${j.validation?.explained ?? 0} explained, ${unexplained} still open`);
      return r;
    },
  },
  {
    id: 'tlf', phase: 'During the trial', title: 'Program the analysis and the study report tables', app: 'TLF Programming Lab', url: GH + 'tlf-programming-lab/',
    story: 'The statisticians take the SDTM package on to the analysis: ADaM datasets for VERDANT-1, the primary endpoint (IGA-CHE treatment success at Week 16), HECSI-75, the safety tables and listing, each output checked by an independent second program. With define.xml and the reviewer’s guide they go into Module 5 next to the SDTM.',
    todo: ['On the Home page, upload the SDTM hand-off zip from step 5: it opens an HRP-301 project on your own data.', 'Program every analysis dataset, table, listing and figure until each matches the independent reference, with program headers and a clean log (Runs & tracker: run all programs).', 'On the Submission page, run the conformance checks, explain what remains, and download the analysis package (.zip).'],
    file: 'Analysis package (.zip, or its analysis.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'tlf-lab-analysis-package', 'This is not a TLF Programming Lab analysis package. Download it from the Submission page (Analysis package).')) return r;
      need(r, j.study?.id === 'HRP-301', `This package is study ${j.study?.id}. Upload your HRP-301 hand-off from step 5 into the lab.`);
      if (j.study?.id === 'HRP-301') need(r, j.handoff?.source?.kind === 'learner', 'This package was made from a hand-off that did not come from your own locked database. Use the hand-off you built in step 4.');
      if (j.handoff?.source) need(r, j.handoff.source.lock === 'hard', `The database behind it is not hard-locked (${j.handoff.source.lock}).`);
      const progs = j.programs ?? [];
      need(r, progs.length >= 9, `The package has ${progs.length} programs; HRP-301 needs all nine.`);
      const off = progs.filter((p) => !p.matched).map((p) => p.id);
      need(r, off.length === 0, `Not yet matching the independent reference: ${off.join(', ')}.`);
      const logs = progs.filter((p) => p.log !== 'clean').map((p) => p.id);
      need(r, logs.length === 0, `Logs with issues: ${logs.join(', ')}. Run all programs again with headers and no warnings.`);
      need(r, (j.conformance?.errors ?? 1) === 0, `${j.conformance?.errors} conformance error(s) to fix.`);
      need(r, (j.conformance?.unexplained ?? 1) === 0, `${j.conformance?.unexplained} conformance finding(s) not explained in the reviewer’s guide.`);
      r.found.push(`Study ${j.study?.id} (${j.study?.cut ?? ''})${j.handoff?.source?.kind === 'learner' ? `, from your locked database (“${j.handoff.source.name}”)` : ''}`, `${progs.filter((p) => p.matched).length} of ${progs.length} programs match the independent reference`, `Conformance: ${j.conformance?.errors ?? '?'} errors, ${j.conformance?.warnings ?? '?'} warnings or notices, ${j.conformance?.explained ?? 0} explained`, (j.files ?? []).includes('define.xml') ? 'define.xml and the reviewer’s guide included' : 'define.xml missing');
      return r;
    },
  },
  {
    id: 'csr', phase: 'During the trial', title: 'Write the clinical study report', app: 'CSR & Narrative Studio', url: GH + 'csr-narrative-studio/',
    story: 'The medical writer turns the tables, listings and figures into the VERDANT-1 clinical study report, structured as ICH E3 requires: every number in the text tied to its cell, the methods in the past tense with the amendment and the changes to the planned analyses, a narrative for each participant with a serious adverse event, and a discussion that claims no more than the results show. The report goes through review and is signed by the author, an approver and the coordinating investigator. It then goes into Module 5.3.5.1 of the NDA and feeds the lay summary.',
    todo: ['In the CSR & Narrative Studio, start a report for HRP-301 and, on the Export page, open your analysis package (.zip) from step 6, so the tables are your own results.', 'Write every section until the text-versus-table checker shows no errors; write and QC the narratives (Narratives page).', 'Take the report through review: resolve the comments, pass QC, sign as author; the approver and the coordinating investigator sign; move it to approved.', 'On the Export page, download “Hand-off for the Ostrevia journey (.json)”.'],
    file: 'CSR & Narrative Studio hand-off (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'csr-studio-handoff', 'This is not a CSR & Narrative Studio hand-off. Download it from the Export page (Hand-off for the Ostrevia journey).')) return r;
      need(r, j.study?.id === 'HRP-301', `This report is for ${j.study?.id}. Write the VERDANT-1 (HRP-301) report.`);
      need(r, j.study?.kind !== 'mission', 'This is a mission project. Start your own HRP-301 report for the journey.');
      if (need(r, j.outputs?.own, 'The report still uses the Studio’s reference tables. Open your analysis package from step 6 on the Export page.')) {
        need(r, j.outputs.from?.kind === 'package', 'Open the analysis package (.zip) from step 6, not a single results file, so the report knows where the data came from.');
        if (j.outputs.from?.kind === 'package') need(r, j.outputs.from.handoff === 'learner', 'The analysis package was not made from your own locked database. Use the package from step 6.');
      }
      need(r, (j.checker?.errors ?? 1) === 0, `${j.checker?.errors} number(s) in the text do not match the tables (sections ${(j.checker?.sections ?? []).join(', ')}).`);
      need(r, (j.toWrite ?? [1]).length === 0, `Sections still to write: ${(j.toWrite ?? []).slice(0, 8).join(', ')}${(j.toWrite ?? []).length > 8 ? '…' : ''}.`);
      const nr = j.narratives;
      if (need(r, nr && nr.needed > 0, 'The narratives have not been measured. Open the Narratives page, write them and run QC.')) need(r, nr.clean === nr.needed, `${nr.clean} of ${nr.needed} narratives pass QC.`);
      need(r, j.stage === 'approved', `The report is at the ${j.stage} stage; take it to approved.`);
      need(r, j.signatures?.investigator, 'The coordinating investigator has not signed (E3 16.1.5).');
      r.found.push(`Study ${j.study?.id}: “${j.study?.project}”, version ${j.version}, ${j.stage}`, `Tables: ${j.outputs?.source}`, `Checker errors: ${j.checker?.errors ?? '?'}; narratives passing QC: ${nr ? `${nr.clean} of ${nr.needed}` : 'not measured'}`);
      return r;
    },
  },
  {
    id: 'lay', phase: 'During the trial', title: 'Write the lay summary of results', app: 'Plain Language Lab', url: GH + 'plain-language-lab/',
    story: 'Within a year of the end of VERDANT-1, the EU Clinical Trials Regulation (Article 37(4) and Annex V) requires a summary of the results that the public can understand, whatever the results. It is written from the same analysis results as the study report, with honest numbers: natural frequencies, differences in words, the uncertainty, and no p-values or promotion.',
    todo: ['Get the results: in the CSR & Narrative Studio (step 7), Export page, download “Lay results for the Plain Language Lab”; or in the TLF Programming Lab, Submission page, download “Analysis results (ARS JSON)” from your analysis in step 6.', 'In the Plain Language Lab, open your VERDANT-1 study from step 3, go to Lay summary and open that results file.', 'Write the sections still to write until all ten Annex V elements pass and the number checks are clear, at grade 8 or below.', 'On the Export page, download the hand-off again.'],
    file: 'Plain Language Lab hand-off (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'plain-language-lab-handoff', 'This is not a Plain Language Lab hand-off. Download it from the Export page (Hand-off for the Ostrevia lifecycle journey).')) return r;
      need(r, j.study?.id === 'HRP-301', `This study is ${j.study?.id}. Use your VERDANT-1 (HRP-301) study.`);
      need(r, j.study?.origin === 'protocol-builder', 'Use the VERDANT-1 study you opened from your own protocol in step 3, not the worked example or a mission.');
      const l = j.lay ?? {};
      if (need(r, l.results, 'No analysis results yet. Open the ARS JSON from the TLF Programming Lab on the Lay summary page.')) {
        need(r, l.results.study === 'HRP-301', `The results are for ${l.results.study}; use the HRP-301 results from step 6.`);
        need(r, !l.results.fromExample, 'The lay summary still uses the app’s worked-example results. Open the analysis results file from your own analysis in step 6.');
      }
      need(r, (l.checks?.failed ?? [1]).length === 0, `Annex V elements not met yet: ${(l.checks?.failed ?? []).join(', ')}.`);
      need(r, (l.numbers ?? []).length === 0, `Number checks to fix: ${(l.numbers ?? []).join(', ')}.`);
      need(r, typeof l.grade === 'number' && l.grade <= (l.target ?? 8), `The summary reads at grade ${l.grade}; the target is ${l.target ?? 8} or below.`);
      r.found.push(`Results from ${l.results?.source ?? 'no file'}${l.results ? ` (${l.results.study})` : ''}`, `Annex V elements: ${(l.checks?.total ?? 0) - (l.checks?.failed ?? []).length} of ${l.checks?.total ?? '?'} met`, `Reading level: grade ${l.grade}; number checks ${(l.numbers ?? []).length ? 'to fix' : 'clear'}`);
      return r;
    },
  },
  {
    id: 'ib', phase: 'During the trial', title: 'Keep the Investigator’s Brochure current', app: 'Protocol Builder', url: GH + 'protocol-builder/',
    story: 'A year after edition 3, the first cohorts of VERDANT-1 and VERDANT-2 and the 52-week cut of HRP-303 are in, with four serious deep vein thromboses. The annual update is due 60 days after the data lock point. Edition 3’s reference safety information still lists a non-serious reaction. Edition 4 must correct it, add what the data now show, and VERDANT-1 must be amended to cite it.',
    todo: ['In the Protocol Builder, open your VERDANT-1 project from step 2, Investigator’s brochure tab: “Use Ostrevia’s IB, edition 3” (or play mission M18 first to practise).', 'Versions tab: start edition 4; bring in the new data, decide the RSI, write the summary of changes, release it and send it to the investigators and the ethics committee.', 'Versions and amendments: amend VERDANT-1 to cite edition 4 and name the new risk in 2.2.1. Then, on the Output tab of the brochure, download the hand-off for the Ostrevia journey.'],
    file: 'IB hand-off (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'protocol-builder-ib-handoff', 'This is not an IB hand-off. Download it from the Investigator’s brochure, Output tab (Hand-off for the Ostrevia journey).')) return r;
      need(r, j.protocol?.id === 'HRP-301', `This IB goes with ${j.protocol?.id}. Use your VERDANT-1 (HRP-301) project.`);
      need(r, !['example', 'mission'].includes(j.protocol?.source), `This is ${j.protocol?.source === 'mission' ? 'a mission project' : 'the app’s worked example'}. Use your own VERDANT-1 project from step 2.`);
      need(r, j.ib?.product === 'lumiravostat', `This IB is for ${j.ib?.product}, not lumiravostat (Ostrevia).`);
      need(r, (j.ib?.edition ?? 0) >= 4 && !!j.ib?.released, `The IB is edition ${j.ib?.edition}${j.ib?.released ? '' : ', not released yet'}. Release edition 4 with the annual update.`);
      need(r, j.protocol?.citesEdition === j.ib?.edition, `VERDANT-1 cites edition ${j.protocol?.citesEdition ?? 'none'} but the IB handed in is edition ${j.ib?.edition}. Amend the protocol to cite it.`);
      need(r, (j.checks?.rsiHigh ?? 1) === 0, `${j.checks?.rsiHigh} high finding(s) in the reference safety information.`);
      need(r, (j.checks?.rsiNotInRisks ?? ['?']).length === 0, `Expected reactions not named as risks in VERDANT-1’s 2.2.1: ${(j.checks?.rsiNotInRisks ?? []).join(', ')}.`);
      need(r, j.checks?.doseAboveIb === false, 'VERDANT-1 doses above the highest dose the IB says humans have had.');
      r.found.push(`IB edition ${j.ib?.edition ?? '?'} released ${j.ib?.released || '(not released)'}, data cut-off ${j.ib?.dataCutoff || '?'}`, `RSI: ${(j.ib?.rsi ?? []).map((t) => `${t.term} (${t.frequency})`).join('; ') || 'empty'}`, `VERDANT-1 version ${j.protocol?.version ?? ''} cites edition ${j.protocol?.citesEdition ?? 'none'}`);
      return r;
    },
  },
  {
    id: 'module2', phase: 'The marketing application', title: 'Write the Module 2 summaries', app: 'eCTD Dossier Builder (Module 2 Summary Writer)', url: GH + 'ectd-dossier-builder/',
    story: 'Before the NDA goes out, the regulatory writers write Module 2: the introduction, the Quality Overall Summary from Module 3, the clinical overview with its benefit-risk section, and the clinical summaries and synopses from the VERDANT-1 results and the other studies. Every number must trace to its source and match it, every key risk must be in the proposed label, and the pooled analyses must be in the ISS and ISE in 5.3.5.3, which 2.7.3 and 2.7.4 point to.',
    todo: ['In the eCTD Dossier Builder, open your Ostrevia US NDA project (not a mission). On the Module 2 tab, in Study data, import your analysis package (.zip) from step 6, so VERDANT-1 is your own results.', 'Write and place 2.2, 2.3, 2.5 (with the benefits and risks table) and 2.7.1 to 2.7.6 in sequence 0000, inserting every value from its source, until the checker shows no errors and nothing typed or out of date. Pool VERDANT-1 and VERDANT-2 for 2.7.3 and 2.7.4.', 'Make sure the ISS and ISE are in 5.3.5.3.', 'On the Module 2 tab, download “Hand-off for the Ostrevia journey (.json)”.'],
    file: 'Module 2 hand-off (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'ectd-dossier-builder/module2-handoff', 'This is not a Module 2 hand-off. On the Module 2 tab of the eCTD Dossier Builder, download “Hand-off for the Ostrevia journey (.json)”.')) return r;
      const p = j.project ?? {};
      need(r, p.productId === OSTREVIA && p.region === 'US' && p.appType === 'nda', 'This hand-off is not from an Ostrevia US NDA project.');
      need(r, !p.mission, 'This is a mission project. Write Module 2 in your own Ostrevia NDA project.');
      const req = ['2.2', '2.3', '2.5', '2.7.1', '2.7.2', '2.7.3', '2.7.4', '2.7.5', '2.7.6'];
      const missing = req.filter((c) => !j.docs?.[c]?.placed);
      need(r, missing.length === 0, `Not written and placed yet: ${missing.join(', ')}.`);
      const placed = req.filter((c) => j.docs?.[c]?.placed);
      const bad = (k) => placed.filter((c) => (j.docs[c][k] ?? 1) > 0);
      need(r, bad('errors').length === 0, `Claim checker errors in ${bad('errors').join(', ')}.`);
      need(r, bad('unlinked').length === 0, `Values typed rather than inserted from their source in ${bad('unlinked').join(', ')}.`);
      need(r, bad('stale').length === 0, `Linked fields out of date in ${bad('stale').join(', ')}.`);
      const br = j.benefitRisk ?? {};
      need(r, (br.benefits ?? 0) >= 2 && (br.risks ?? 0) >= 2, '2.5.6 needs at least two key benefits and two key risks in its table.');
      need(r, (br.label ?? [1]).length === 0, `2.5.6 and the proposed label disagree: ${(br.label ?? []).join(' ')}`);
      const ig = j.integrated ?? {};
      need(r, ig.iss && ig.ise, 'The ISS and the ISE must be in 5.3.5.3.');
      need(r, (ig.findings ?? [1]).length === 0, `Integrated analyses: ${(ig.findings ?? []).join(' ')}`);
      const v = j.verdant1 ?? {};
      need(r, v.randomised === 45 && v.planned === 324, `VERDANT-1 should be the first cohort of 45 of 324 planned (the hand-off says ${v.randomised} of ${v.planned}).`);
      need(r, v.own && /^TLF Programming Lab analysis package/.test(v.source ?? ''), 'VERDANT-1 still uses the builder’s reference outputs. Import your analysis package from step 6 on the Module 2 tab, as the study report in step 7 did.');
      r.found.push(`Sequence ${j.sequence}: ${placed.length} of ${req.length} Module 2 documents placed${(j.docs?.['2.4']?.placed ? ', with 2.4' : '')}`, `Claim checker: ${placed.reduce((n, c) => n + (j.docs[c].errors ?? 0), 0)} errors, ${placed.reduce((n, c) => n + (j.docs[c].warnings ?? 0), 0)} warnings`, `2.5.6: ${br.benefits ?? 0} benefits, ${br.risks ?? 0} risks; ISS ${ig.iss ? 'and' : 'or'} ISE ${ig.iss && ig.ise ? 'in 5.3.5.3' : 'missing'}`, `VERDANT-1: ${v.randomised} of ${v.planned} planned, from ${v.source ?? 'no file'}`);
      return r;
    },
  },
  {
    id: 'nda', phase: 'The marketing application', title: 'File the NDA', app: 'eCTD Dossier Builder', url: GH + 'ectd-dossier-builder/',
    story: 'The phase 3 studies VERDANT-1 and VERDANT-2 succeed. Halcyon Ridge files the new drug application for Ostrevia 10 mg and 25 mg: Module 1 with Form FDA 356h, the Module 2 summaries, the quality, nonclinical and clinical modules, as sequence 0000.',
    todo: ['Create a project: Ostrevia, US NDA (or start mission 1, which builds the same sequence).', 'Build sequence 0000, clear the validator and publish it.', 'Export the project file. Keep it: the next steps add to it.'],
    file: 'eCTD project file (.json)',
    check(j, journey) {
      const r = res(); const p = ectdProject(r, j); if (!p) return r;
      need(r, p.productId === OSTREVIA, `This project is for a different product (${p.productId}). Use Ostrevia.`);
      need(r, p.region === 'US' && p.appType === 'nda', 'This project is not a US NDA.');
      // The NDA carries the Module 2 written in step 10: check that step first.
      if (journey) need(r, journey.module2?.ok, 'Check step 10 (the Module 2 summaries) first: the NDA carries them.');
      const s0 = (p.sequences ?? []).find((s) => s.number === '0000');
      sent(r, s0, 'The original NDA');
      if (s0) r.found.push(seqLine(s0));
      return r;
    },
  },
  {
    id: 'cmc', phase: 'After approval', title: 'Classify a manufacturing change', app: 'Variations Classifier', url: GH + 'variations-classifier/',
    story: 'Ostrevia is approved. A year later manufacturing wants to change the product (a new site, a tighter specification, a longer shelf life). Regulatory decides how the change is reported to FDA (prior approval, CBE-30, CBE-0 or annual report), then sends a change package to publishing.',
    todo: ['Open a case for Ostrevia in the US and add the change.', 'Answer the questions and confirm the category.', 'Download the change package from the case.'],
    file: 'Change package (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.kind === 'variations-classifier/change-package', 'This is not a change package from the Variations Classifier. Download it from the case (Change package).')) return r;
      need(r, j.product?.ectdProductId === OSTREVIA, `The package is for ${j.product?.brandName ?? 'another product'}. Use Ostrevia.`);
      r.found.push(`${j.product?.brandName} · ${j.region} · ${j.submission?.categoryLabel}`, j.submission?.description ?? '', `${(j.changes ?? []).length} section change(s) for the eCTD`);
      return r;
    },
  },
  {
    id: 'label', phase: 'After approval', title: 'Update the label for a new safety signal', app: 'Labelling Workbench', url: GH + 'labelling-workbench/',
    story: 'Pharmacovigilance confirms a signal: hepatitis B virus reactivation. The company core data sheet goes to version 4.0, and every market’s label must follow. In the US that means new warning text in the prescribing information and a labeling supplement.',
    todo: ['Open the sample “Ostrevia: roll out CCDS 4.0 (hepatitis B reactivation)” from the Projects page.', 'Make CCDS 4.0 effective, start the change request and write the new US wording in the prescribing information and Medication Guide.', 'On the Changes tab, download the labelling package for that change.'],
    file: 'Labelling package (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.kind === 'labelling-workbench/labelling-package', 'This is not a labelling package from the Labelling Workbench. Download it from the change request on the Changes tab.')) return r;
      need(r, j.product?.ectdProductId === OSTREVIA, `The package is for ${j.product?.brandName ?? 'another product'}. Use Ostrevia.`);
      need(r, j.region === 'US', `The package is for ${j.region}; this story follows the US application.`);
      need(r, /^Labeling supplement:/.test(j.submission?.description ?? ''), 'This package holds every label in the project, not the change. Download it from the change request on the Changes tab.');
      const drafts = (j.documents ?? []).filter((d) => d.status !== 'approved').length;
      r.found.push(`${j.product?.brandName} · ${j.region} · ${j.submission?.description ?? ''}`, `${(j.documents ?? []).length} document(s), ${drafts} still draft`);
      return r;
    },
  },
  {
    id: 'lifecycle', phase: 'After approval', title: 'Put both changes into the dossier', app: 'eCTD Dossier Builder', url: GH + 'ectd-dossier-builder/',
    story: 'Publishing imports the change package and the labelling package into the NDA project from step 10. Each becomes a new sequence that replaces the right documents, so the dossier shows the product’s whole history.',
    todo: ['Import the NDA project file from step 11, if it is not still in the app.', 'On the Sequences tab, use Import change package and Import labelling package.', 'Place the documents each to-do list asks for (with Form FDA 356h in 1.1), clear the validator, publish both sequences and export the project file again.'],
    file: 'eCTD project file (.json)',
    check(j) {
      const r = res(); const p = ectdProject(r, j); if (!p) return r;
      need(r, p.productId === OSTREVIA && p.appType === 'nda', 'This is not the Ostrevia NDA project.');
      const seqs = p.sequences ?? [];
      const cmc = seqs.find((s) => s.changePackage), lab = seqs.find((s) => s.labellingPackage);
      if (need(r, cmc, 'No sequence was made from a change package yet.')) sent(r, cmc, 'The manufacturing change');
      if (need(r, lab, 'No sequence was made from a labelling package yet.')) sent(r, lab, 'The labeling supplement');
      if (lab) need(r, /^Labeling supplement:/.test(lab.description ?? ''), 'The labelling sequence was not made from the CCDS 4.0 change request. Import the package from the change (step 13).');
      r.found.push(...[...seqs].sort((a, b) => a.number.localeCompare(b.number)).map(seqLine));
      return r;
    },
  },
  {
    id: 'psur', phase: 'After approval', title: 'Report its safety every period', app: 'Aggregate Report Planner', url: GH + 'aggregate-report-planner/',
    story: 'Ostrevia has now been marketed for three years. Its EU periodic safety update report for the year to 13 March 2026 has to take in a signal that became an important identified risk (venous thromboembolism): the numbers checked against the safety database, the signal and risk evaluation, the RMP checklist, a benefit-risk effects table, and the label and IB hand-offs. The EU QPPV, not the author, reviews it and signs it off before it goes to the PSUR Repository.',
    todo: ['In the Aggregate Report Planner, Reports tab, start the EU PSUR (PBRER format) for 14 March 2025 to 13 March 2026 and fill the key figures from the data.', 'Write every section, build the effects table, complete the RMP checklist and export the labelling and RSI hand-offs, until no high finding is left.', 'In Review and sign-off, name yourself as author and another person as reviewer with the role EU QPPV; send it for review, resolve the comments, give a reason for any medium finding, and sign off.', 'Download “Report file”.'],
    file: 'Aggregate Report Planner report file (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'aggregate-planner/report', 'This is not a report file from the Aggregate Report Planner. Download it from the report (Report file).')) return r;
      need(r, j.product?.inn === 'lumiravostat', `This report is for ${j.product?.brand ?? 'another product'}. Use Ostrevia.`);
      need(r, j.report?.type === 'PBRER' && j.report?.region === 'EU', `This is a ${j.report?.kind ?? 'different report'}. Write the EU PSUR (PBRER format).`);
      need(r, (j.findings?.high ?? 1) === 0, `${j.findings?.high} high finding(s) are still open in the report.`);
      need(r, j.review?.stage === 'signed off' && j.review?.signoff, 'The report is not signed off yet. Take it through Review and sign-off.');
      if (j.review?.signoff) {
        need(r, j.review.signoff.role === 'EU QPPV', `It was signed off by the ${j.review.signoff.role}; an EU PSUR is signed off by the EU QPPV.`);
        need(r, (j.review.reviewer ?? '').trim().toLowerCase() !== (j.review.author ?? '').trim().toLowerCase(), 'The reviewer is the author. Someone else signs off.');
      }
      need(r, (j.review?.openComments ?? 1) === 0, 'Review comments are still open.');
      r.found.push(`${j.product?.brand} · ${j.report?.kind} · ${j.report?.start} to ${j.report?.dataLockPoint}`, `Findings: ${j.findings?.high ?? '?'} high, ${j.findings?.medium ?? '?'} medium`, j.review?.signoff ? `Signed off by ${j.review.signoff.by} (${j.review.signoff.role}) on ${j.review.signoff.date}, version ${j.review.signoff.version}` : `Review stage: ${j.review?.stage ?? 'none'}`);
      return r;
    },
  },
  {
    id: 'publish', phase: 'Publication', title: 'Publish the primary results', app: 'Reporting Guideline Navigator', url: GH + 'reporting-guideline-navigator/',
    story: 'The VERDANT-1 results go to a journal as well as to the regulators. The paper is checked item by item against CONSORT 2025, the abstract keeps to the journal’s limits with every number traced to the study outputs and the trial registration number, the authors are those who meet all four ICMJE criteria, and the medical writing support is acknowledged with its funder, as GPP 2022 asks.',
    todo: ['In the Reporting Guideline Navigator, open the VERDANT-1 article from the library (not a mission).', 'In the Checklist workspace, tag every CONSORT 2025 item; none may be missing.', 'On the Abstract page, write the Fennick Journal abstract until every check passes, with the registration number.', 'On the Authorship page, list the authors, each meeting all four ICMJE criteria, and write the writing acknowledgement.', 'On the Export page, download “Journey hand-off (.json)”.'],
    file: 'Reporting Guideline Navigator hand-off (.json)',
    check(j) {
      const r = res();
      if (!need(r, j?.format === 'reporting-guideline-navigator-handoff', 'This is not a Reporting Guideline Navigator hand-off. Download it from the Export page (Journey hand-off).')) return r;
      need(r, j.study?.id === 'HRP-301', `This paper is for ${j.study?.id}. Open the VERDANT-1 (HRP-301) article.`);
      need(r, j.study?.kind !== 'mission', 'This is a mission project. Open the VERDANT-1 article from the library for the journey.');
      need(r, (j.consort?.untagged ?? [1]).length === 0, `CONSORT 2025 items still untagged: ${(j.consort?.untagged ?? []).slice(0, 10).join(', ')}${(j.consort?.untagged ?? []).length > 10 ? '…' : ''}.`);
      need(r, (j.consort?.missing ?? [1]).length === 0, `CONSORT 2025 items marked missing: ${(j.consort?.missing ?? []).join(', ')}.`);
      if (need(r, j.abstract, 'No Fennick Journal abstract yet. Write it on the Abstract page.')) {
        need(r, (j.abstract.failed ?? [1]).length === 0, `Abstract checks failing: ${(j.abstract.failed ?? []).join('; ')}.`);
        need(r, j.abstract.registration === j.registration?.expected, `The abstract gives the registration as ${j.abstract.registration ?? 'nothing'}; it is ${j.registration?.expected}.`);
      }
      if (need(r, (j.authorship?.authors ?? 0) >= 1, 'No authors listed. Add them on the Authorship page.')) need(r, j.authorship.meetingAllFour === j.authorship.authors, `${j.authorship.authors - j.authorship.meetingAllFour} author(s) do not meet all four ICMJE criteria.`);
      need(r, j.acknowledgement?.ok, 'The medical writing acknowledgement is missing or incomplete: name the writer, their qualification, the company and who paid.');
      r.found.push(`“${j.study?.project}”`, `CONSORT 2025: ${(j.consort?.items ?? 0) - (j.consort?.untagged ?? []).length} of ${j.consort?.items} items tagged`, `Abstract: ${j.abstract ? `${(j.abstract.failed ?? []).length} checks failing, registration ${j.abstract.registration ?? 'none'}` : 'not written'}`, `Authors: ${j.authorship?.authors ?? 0}, all four criteria met by ${j.authorship?.meetingAllFour ?? 0}`);
      return r;
    },
  },
];

export const STEP_IDS = STEPS.map((s) => s.id);

const storeKey = "med-doc-progress-v1";

const state = {
  progress: loadProgress(),
  sorterIndex: 0,
  denialIndex: 0,
  modifierIndex: 0,
  quizIndex: 0,
  quizStartedAt: Date.now(),
  selectedVisual: "flow"
};

const roadmap = [
  ["Medical language", "Learn anatomy direction, body systems, common diseases, and procedure words before trying to code full charts."],
  ["ICD-10-CM", "Use Index first, verify in Tabular, then apply official guidelines, notes, laterality, and sequencing."],
  ["CPT + HCPCS", "Learn E/M, procedure sections, modifiers, supplies, drugs, units, and documentation support."],
  ["Billing workflow", "Understand eligibility, authorization, claim creation, scrubber edits, payment posting, denials, and appeals."],
  ["Timed practice", "Use mixed cases under time pressure. Review rationales instead of just counting right answers."],
  ["Certification plan", "Pick CPC, CPB, CCA, CCS, or CCS-P based on your job target and verify current exam rules."]
];

const sorterItems = [
  { item: "Type 2 diabetes with diabetic CKD", answer: "ICD-10-CM", why: "It describes the patient's diagnosis and supports medical necessity." },
  { item: "Office visit with moderate MDM", answer: "CPT", why: "E/M visit services are reported with CPT codes." },
  { item: "Wheelchair supplied to patient", answer: "HCPCS Level II", why: "DME and many supplies are commonly reported with HCPCS Level II." },
  { item: "Inpatient excision of liver, open approach", answer: "ICD-10-PCS", why: "Inpatient hospital procedures use ICD-10-PCS, not CPT." },
  { item: "Screening mammogram diagnosis reason", answer: "ICD-10-CM", why: "Screening, history, and status reasons use ICD-10-CM Z codes." },
  { item: "Drug administered in billable units", answer: "HCPCS Level II", why: "Many drugs are billed with HCPCS Level II and payer-specific units." }
];

const denialItems = [
  {
    prompt: "Claim denied CO-197: authorization/certification missing. Service required prior authorization.",
    options: ["Submit a corrected claim with a new diagnosis", "Check auth record and payer retro-auth/appeal rules", "Bill the patient immediately", "Remove the procedure code"],
    answer: 1,
    why: "Authorization denials need root-cause review. Changing codes without documentation support is not appropriate."
  },
  {
    prompt: "Claim rejected before adjudication because subscriber DOB does not match payer file.",
    options: ["Appeal medical necessity", "Correct demographic or payer eligibility data", "Add modifier 59", "Use a Z code"],
    answer: 1,
    why: "A rejection is usually a front-end data problem. Fix registration/eligibility data before resubmitting."
  },
  {
    prompt: "Claim denied CO-50. Payer policy says submitted diagnosis does not support the test.",
    options: ["Change to a payable diagnosis from memory", "Review documentation and coverage policy before appeal or correction", "Always write it off", "Send the same claim again"],
    answer: 1,
    why: "Medical necessity denials require documentation and policy review. Codes must be supported by the chart."
  },
  {
    prompt: "Payer denied duplicate claim. The billing system shows a prior submission still pending.",
    options: ["Check claim status before rebilling", "Submit five new claims", "Use modifier 25", "Change the NPI"],
    answer: 0,
    why: "Duplicate denials often come from rebilling too soon. Check status and payer trace numbers."
  }
];

const modifierItems = [
  { prompt: "Professional interpretation only; provider does not own the imaging equipment.", answer: "26", why: "Modifier 26 reports the professional component." },
  { prompt: "Significant, separately identifiable E/M on same day as a minor procedure.", answer: "25", why: "Modifier 25 may apply when documentation supports a separate E/M service." },
  { prompt: "Decision for major surgery made during the E/M visit.", answer: "57", why: "Modifier 57 identifies the E/M where the decision for surgery is made." },
  { prompt: "Repeat clinical diagnostic lab test on the same day for medically necessary reasons.", answer: "91", why: "Modifier 91 is used for repeat clinical diagnostic lab tests." },
  { prompt: "Left side only.", answer: "LT", why: "LT identifies the left side." },
  { prompt: "Procedure was reduced but not fully discontinued.", answer: "52", why: "Modifier 52 reports reduced services." }
];

const quizItems = [
  {
    q: "Which sequence is the safest ICD-10-CM lookup process?",
    options: ["Tabular only", "Index only", "Index, Tabular, guidelines, sequencing", "Search online and copy the first result"],
    answer: 2,
    why: "The Index points you toward a code, but Tabular notes and official guidelines control final code selection."
  },
  {
    q: "Which term means the payer processed the claim but did not pay as submitted?",
    options: ["Rejection", "Denial", "Eligibility", "Credentialing"],
    answer: 1,
    why: "A denial happens after adjudication. A rejection usually stops before adjudication."
  },
  {
    q: "What does medical necessity connect?",
    options: ["Provider name to tax ID", "Why the patient needs what was done", "The claim number to the check number", "The deductible to the copay"],
    answer: 1,
    why: "Medical necessity links diagnosis, documentation, service, and payer coverage rules."
  },
  {
    q: "For 2026 exam prep, what is risky about a 2021 ICD-10-CM Tabular List?",
    options: ["It is too detailed", "It may contain outdated codes and notes", "It contains no diagnosis codes", "It replaces CPT"],
    answer: 1,
    why: "Codes and guidelines change. Use current-year materials for exams and live coding."
  },
  {
    q: "Which organization maintains CPT?",
    options: ["CDC/NCHS", "AMA", "WHO", "NUCC"],
    answer: 1,
    why: "CPT is maintained by the American Medical Association."
  }
];

const scenarios = [
  {
    title: "Diabetes Follow-Up",
    note: "Established patient. Assessment: Type 2 diabetes with diabetic peripheral neuropathy. Long-term insulin use. Hypertension. Medication adjusted and foot exam documented.",
    checks: ["Identify diabetes combination-code concept.", "Consider long-term insulin status code if supported.", "Do not code symptoms separately if integral.", "E/M level must be supported by MDM or time."]
  },
  {
    title: "CO-50 Medical Necessity Denial",
    note: "Payer denied a diagnostic test as not medically necessary. Superbill diagnosis was submitted, but payer LCD requires more specific documented support.",
    checks: ["Review payer policy and submitted diagnosis pointers.", "Verify whether documentation supports more specificity.", "Do not change diagnosis just to get paid.", "Appeal if service is supported and payer processed incorrectly."]
  },
  {
    title: "Injury Encounter",
    note: "Patient fell from a ladder at home and fractured the left distal radius. Initial active treatment encounter documented.",
    checks: ["Check laterality.", "Check seventh character requirement.", "Review external cause/place/activity code use.", "Verify fracture type and encounter details."]
  }
];

const glossary = [
  ["ICD-10-CM", "U.S. diagnosis coding system used to explain why the patient was seen.", "coding"],
  ["CPT", "Procedure and service code set maintained by AMA.", "coding"],
  ["HCPCS Level II", "Codes for supplies, drugs, DME, ambulance, and services not fully represented by CPT.", "coding"],
  ["ICD-10-PCS", "Inpatient hospital procedure coding system.", "coding"],
  ["Tabular List", "ICD-10-CM chapter list where codes and notes are verified.", "coding"],
  ["Alphabetic Index", "ICD-10-CM lookup section organized by diagnosis terms.", "coding"],
  ["Excludes1", "Generally means the two conditions should not be coded together unless an exception applies.", "coding"],
  ["Excludes2", "Means the excluded condition is not included but may be coded separately if present.", "coding"],
  ["Modifier", "Two-character CPT/HCPCS indicator explaining a special circumstance.", "modifier"],
  ["Modifier 25", "Separately identifiable E/M on the same day as another service.", "modifier"],
  ["Modifier 26", "Professional component only.", "modifier"],
  ["Modifier 57", "Decision for surgery.", "modifier"],
  ["Modifier 59", "Distinct procedural service; high audit risk if unsupported.", "modifier"],
  ["Clean claim", "Claim with required information that can be processed without preventable errors.", "billing"],
  ["Rejection", "Claim stopped before adjudication, often for invalid or missing data.", "billing"],
  ["Denial", "Claim processed but not paid as submitted.", "denial"],
  ["CO-50", "Common denial group/reason meaning medical necessity issue.", "denial"],
  ["CO-97", "Service included in another paid service or procedure.", "denial"],
  ["CO-197", "Authorization, certification, or notification missing.", "denial"],
  ["EOB", "Explanation of Benefits; payer statement explaining claim processing.", "acronym"],
  ["ERA", "Electronic Remittance Advice; electronic payment/denial details.", "acronym"],
  ["NCCI", "National Correct Coding Initiative edits for bundled or mutually exclusive code pairs.", "acronym"],
  ["MUE", "Medically Unlikely Edit limiting likely units of service.", "acronym"],
  ["NPI", "National Provider Identifier.", "acronym"],
  ["POS", "Place of Service code.", "acronym"],
  ["AR", "Accounts Receivable; money owed to the provider.", "acronym"],
  ["RCM", "Revenue Cycle Management.", "acronym"],
  ["LCD", "Local Coverage Determination from a Medicare contractor.", "acronym"],
  ["NCD", "National Coverage Determination.", "acronym"]
];

const visuals = {
  flow: `
    <svg class="visual-svg" viewBox="0 0 1120 520" role="img" aria-label="Interactive claim flow">
      <rect width="1120" height="520" fill="#fbfcff"/>
      ${flowNode(40, 90, "1", "Schedule", "Demographics, insurance, reason for visit", "#dbeafe")}
      ${flowNode(260, 90, "2", "Verify", "Eligibility, benefits, referrals, authorizations", "#fff0d9")}
      ${flowNode(480, 90, "3", "Document", "Provider record supports codes and necessity", "#ecfdf5")}
      ${flowNode(700, 90, "4", "Code", "ICD-10-CM, CPT, HCPCS, modifiers", "#eee7ff")}
      ${flowNode(920, 90, "5", "Claim", "Service lines, units, POS, NPI, diagnosis pointers", "#dbeafe")}
      ${flowNode(260, 320, "8", "Denials", "Fix root cause: auth, policy, edits, data", "#ffe4e0")}
      ${flowNode(480, 320, "7", "Payment", "Allowed, paid, adjusted, patient responsibility", "#ecfdf5")}
      ${flowNode(700, 320, "6", "Adjudication", "Payer applies contract and coverage rules", "#fff0d9")}
      ${arrow(200, 160, 250, 160)}${arrow(420, 160, 470, 160)}${arrow(640, 160, 690, 160)}${arrow(860, 160, 910, 160)}
      ${arrow(1020, 230, 1020, 280)}${arrow(920, 390, 870, 390)}${arrow(700, 390, 650, 390)}${arrow(480, 390, 430, 390)}
      <text x="40" y="480" font-family="Arial" font-size="18" fill="#5d677c">Real-world rule: most denials are created upstream, before the claim is ever submitted.</text>
    </svg>`,
  lookup: `
    <svg class="visual-svg" viewBox="0 0 1120 540" role="img" aria-label="ICD-10-CM lookup visual">
      <rect width="1120" height="540" fill="#fbfcff"/>
      ${wideNode(70, 70, "Read chart", "Reason for encounter, confirmed diagnoses, symptoms, status, injuries")}
      ${wideNode(70, 165, "Index first", "Find main term, subterm, cross-reference, default code")}
      ${wideNode(70, 260, "Tabular verification", "Includes, Excludes, Code first, Use additional code, laterality")}
      ${wideNode(70, 355, "Guideline decision", "Chapter rules, sequencing, specificity, seventh character")}
      <path d="M540 112 C670 112 660 210 790 210" stroke="#2764d8" stroke-width="5" fill="none"/>
      <path d="M540 302 C670 302 660 400 790 400" stroke="#117d61" stroke-width="5" fill="none"/>
      <rect x="780" y="145" width="270" height="105" rx="8" fill="#fff0d9" stroke="#f1b86c" stroke-width="2"/>
      <text x="810" y="185" font-family="Arial" font-size="22" font-weight="700" fill="#172033">Risk</text>
      <text x="810" y="214" font-family="Arial" font-size="15" fill="#5d677c">Index-only coding misses notes.</text>
      <rect x="780" y="335" width="270" height="105" rx="8" fill="#ecfdf5" stroke="#8ee6c1" stroke-width="2"/>
      <text x="810" y="375" font-family="Arial" font-size="22" font-weight="700" fill="#172033">Goal</text>
      <text x="810" y="404" font-family="Arial" font-size="15" fill="#5d677c">A defensible, documented code.</text>
    </svg>`,
  claim: `
    <svg class="visual-svg" viewBox="0 0 1120 540" role="img" aria-label="Claim anatomy visual">
      <rect width="1120" height="540" fill="#fbfcff"/>
      <rect x="70" y="70" width="980" height="400" rx="8" fill="#fff" stroke="#d7deea" stroke-width="2"/>
      <text x="105" y="118" font-family="Arial" font-size="28" font-weight="700" fill="#172033">Professional Claim Anatomy</text>
      ${claimBox(105, 155, "Patient", "Name, DOB, address, guarantor")}
      ${claimBox(405, 155, "Payer", "Member ID, group, COB order")}
      ${claimBox(705, 155, "Provider", "NPI, TIN, taxonomy, signature")}
      ${claimBox(105, 295, "Diagnosis", "ICD-10-CM and diagnosis pointers")}
      ${claimBox(405, 295, "Service Line", "CPT/HCPCS, modifiers, units, charges")}
      ${claimBox(705, 295, "Context", "DOS, POS, auth, referral, attachments")}
      <text x="105" y="445" font-family="Arial" font-size="17" fill="#5d677c">A clean claim requires accurate data plus documentation-supported codes.</text>
    </svg>`,
  denial: `
    <svg class="visual-svg" viewBox="0 0 1120 540" role="img" aria-label="Denial workflow visual">
      <rect width="1120" height="540" fill="#fbfcff"/>
      ${flowNode(70, 70, "1", "Read ERA/EOB", "CARC, RARC, payer notes", "#ffe4e0")}
      ${flowNode(330, 70, "2", "Classify", "Data, auth, policy, coding, duplicate, timely filing", "#fff0d9")}
      ${flowNode(590, 70, "3", "Verify", "Chart, payer policy, claim history", "#dbeafe")}
      ${flowNode(850, 70, "4", "Choose action", "Correct, appeal, request records, write off", "#ecfdf5")}
      ${arrow(230, 140, 320, 140)}${arrow(490, 140, 580, 140)}${arrow(750, 140, 840, 140)}
      <rect x="120" y="315" width="880" height="95" rx="8" fill="#fff" stroke="#d7deea" stroke-width="2"/>
      <text x="155" y="352" font-family="Arial" font-size="22" font-weight="700" fill="#172033">Never do this</text>
      <text x="155" y="383" font-family="Arial" font-size="16" fill="#5d677c">Do not change diagnosis, modifier, units, or provider data unless the documentation and rules support it.</text>
    </svg>`,
  codesets: `
    <svg class="visual-svg" viewBox="0 0 1120 540" role="img" aria-label="Code sets visual">
      <rect width="1120" height="540" fill="#fbfcff"/>
      ${codeSetCard(70, 85, "ICD-10-CM", "Why?", "Diagnoses, symptoms, Z codes", "#dbeafe")}
      ${codeSetCard(595, 85, "CPT", "What professional service?", "E/M, surgery, radiology, medicine", "#ecfdf5")}
      ${codeSetCard(70, 300, "HCPCS Level II", "What supply/drug/item?", "DME, drugs, ambulance, supplies", "#fff0d9")}
      ${codeSetCard(595, 300, "ICD-10-PCS", "What inpatient procedure?", "Facility inpatient root operation coding", "#eee7ff")}
    </svg>`
};

function flowNode(x, y, n, title, body, fill) {
  return `<rect x="${x}" y="${y}" width="180" height="140" rx="8" fill="${fill}" stroke="#d7deea" stroke-width="2"/>
    <text x="${x + 20}" y="${y + 38}" font-family="Arial" font-size="18" font-weight="700" fill="#172033">${n}. ${title}</text>
    <foreignObject x="${x + 20}" y="${y + 55}" width="140" height="70"><p xmlns="http://www.w3.org/1999/xhtml" style="font:14px Arial;margin:0;color:#5d677c">${body}</p></foreignObject>`;
}

function wideNode(x, y, title, body) {
  return `<rect x="${x}" y="${y}" width="470" height="72" rx="8" fill="#fff" stroke="#d7deea" stroke-width="2"/>
    <text x="${x + 22}" y="${y + 30}" font-family="Arial" font-size="19" font-weight="700" fill="#172033">${title}</text>
    <text x="${x + 22}" y="${y + 53}" font-family="Arial" font-size="14" fill="#5d677c">${body}</text>`;
}

function claimBox(x, y, title, body) {
  return `<rect x="${x}" y="${y}" width="245" height="92" rx="8" fill="#f8fafc" stroke="#d7deea" stroke-width="2"/>
    <text x="${x + 18}" y="${y + 34}" font-family="Arial" font-size="19" font-weight="700" fill="#172033">${title}</text>
    <text x="${x + 18}" y="${y + 61}" font-family="Arial" font-size="14" fill="#5d677c">${body}</text>`;
}

function codeSetCard(x, y, title, question, body, fill) {
  return `<rect x="${x}" y="${y}" width="455" height="155" rx="8" fill="${fill}" stroke="#d7deea" stroke-width="2"/>
    <text x="${x + 28}" y="${y + 44}" font-family="Arial" font-size="26" font-weight="700" fill="#172033">${title}</text>
    <text x="${x + 28}" y="${y + 80}" font-family="Arial" font-size="18" font-weight="700" fill="#334155">${question}</text>
    <text x="${x + 28}" y="${y + 113}" font-family="Arial" font-size="15" fill="#5d677c">${body}</text>`;
}

function arrow(x1, y1, x2, y2) {
  return `<defs><marker id="arr" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto"><path d="M2,2 L10,6 L2,10 Z" fill="#334155"/></marker></defs><path d="M${x1} ${y1} L${x2} ${y2}" stroke="#334155" stroke-width="3" fill="none" marker-end="url(#arr)"/>`;
}

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || { correct: 0, attempts: 0, streak: 0, games: {} };
  } catch {
    return { correct: 0, attempts: 0, streak: 0, games: {} };
  }
}

function saveProgress() {
  localStorage.setItem(storeKey, JSON.stringify(state.progress));
  renderProgress();
}

function recordResult(game, correct) {
  state.progress.attempts += 1;
  state.progress.games[game] = true;
  if (correct) {
    state.progress.correct += 1;
    state.progress.streak += 1;
  } else {
    state.progress.streak = 0;
  }
  saveProgress();
}

function renderProgress() {
  const pct = state.progress.attempts ? Math.round((state.progress.correct / state.progress.attempts) * 100) : 0;
  const ring = document.querySelector("#progressRing");
  const offset = 364.4 - (364.4 * pct) / 100;
  ring.style.strokeDashoffset = String(offset);
  document.querySelector("#progressPct").textContent = `${pct}%`;
  document.querySelector("#statCorrect").textContent = state.progress.correct;
  document.querySelector("#statAttempts").textContent = state.progress.attempts;
  document.querySelector("#statStreak").textContent = state.progress.streak;
  document.querySelector("#statGames").textContent = Object.keys(state.progress.games).length;
}

function renderRoadmap() {
  document.querySelector("#roadmapSteps").innerHTML = roadmap.map((step, index) => `
    <article class="road-step" data-step="${index + 1}">
      <strong>${step[0]}</strong>
      <p>${step[1]}</p>
    </article>
  `).join("");
}

function renderVisual() {
  document.querySelector("#visualStage").innerHTML = visuals[state.selectedVisual];
  document.querySelectorAll(".tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.visual === state.selectedVisual);
  });
}

function renderSorter() {
  const item = sorterItems[state.sorterIndex % sorterItems.length];
  document.querySelector("#sorterGame").innerHTML = `
    <div class="prompt-card"><strong>${item.item}</strong><span>Which code set fits best?</span></div>
    <div class="choice-grid">
      ${["ICD-10-CM", "CPT", "HCPCS Level II", "ICD-10-PCS"].map(choice => `<button class="choice" type="button" data-answer="${choice}">${choice}</button>`).join("")}
    </div>
    <div class="feedback" id="sorterFeedback">Pick an answer.</div>
    <div class="game-footer"><span>${state.sorterIndex + 1} / ${sorterItems.length}</span><button class="small-action primary" type="button" id="nextSorter">Next</button></div>
  `;
  document.querySelectorAll("#sorterGame .choice").forEach(btn => {
    btn.addEventListener("click", () => {
      const correct = btn.dataset.answer === item.answer;
      btn.classList.add(correct ? "selected" : "wrong");
      const fb = document.querySelector("#sorterFeedback");
      fb.className = `feedback ${correct ? "good" : "bad"}`;
      fb.textContent = `${correct ? "Correct." : `Not quite. Correct answer: ${item.answer}.`} ${item.why}`;
      recordResult("sorter", correct);
    }, { once: true });
  });
  document.querySelector("#nextSorter").addEventListener("click", () => {
    state.sorterIndex = (state.sorterIndex + 1) % sorterItems.length;
    renderSorter();
  });
}

function renderDenial() {
  const item = denialItems[state.denialIndex % denialItems.length];
  document.querySelector("#denialGame").innerHTML = `
    <div class="prompt-card"><strong>Denial Scenario</strong><span>${item.prompt}</span></div>
    <div class="option-grid">
      ${item.options.map((option, i) => `<button class="option-btn" type="button" data-index="${i}">${option}</button>`).join("")}
    </div>
    <div class="feedback" id="denialFeedback">Choose the next action.</div>
    <div class="game-footer"><span>${state.denialIndex + 1} / ${denialItems.length}</span><button class="small-action primary" type="button" id="nextDenial">Next</button></div>
  `;
  document.querySelectorAll("#denialGame .option-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const correct = Number(btn.dataset.index) === item.answer;
      btn.classList.add(correct ? "correct" : "wrong");
      const fb = document.querySelector("#denialFeedback");
      fb.className = `feedback ${correct ? "good" : "bad"}`;
      fb.textContent = `${correct ? "Correct." : "Not the safest action."} ${item.why}`;
      recordResult("denials", correct);
    }, { once: true });
  });
  document.querySelector("#nextDenial").addEventListener("click", () => {
    state.denialIndex = (state.denialIndex + 1) % denialItems.length;
    renderDenial();
  });
}

function renderModifier() {
  const item = modifierItems[state.modifierIndex % modifierItems.length];
  const choices = ["25", "26", "50", "52", "57", "59", "76", "91", "LT", "RT"].sort(() => Math.random() - 0.5).slice(0, 4);
  if (!choices.includes(item.answer)) choices[0] = item.answer;
  choices.sort();
  document.querySelector("#modifierGame").innerHTML = `
    <div class="prompt-card"><strong>${item.prompt}</strong><span>Which modifier fits best?</span></div>
    <div class="choice-grid">
      ${choices.map(choice => `<button class="choice" type="button" data-answer="${choice}">${choice}</button>`).join("")}
    </div>
    <div class="feedback" id="modifierFeedback">Pick a modifier.</div>
    <div class="game-footer"><span>${state.modifierIndex + 1} / ${modifierItems.length}</span><button class="small-action primary" type="button" id="nextModifier">Next</button></div>
  `;
  document.querySelectorAll("#modifierGame .choice").forEach(btn => {
    btn.addEventListener("click", () => {
      const correct = btn.dataset.answer === item.answer;
      btn.classList.add(correct ? "selected" : "wrong");
      const fb = document.querySelector("#modifierFeedback");
      fb.className = `feedback ${correct ? "good" : "bad"}`;
      fb.textContent = `${correct ? "Correct." : `Correct answer: ${item.answer}.`} ${item.why}`;
      recordResult("modifiers", correct);
    }, { once: true });
  });
  document.querySelector("#nextModifier").addEventListener("click", () => {
    state.modifierIndex = (state.modifierIndex + 1) % modifierItems.length;
    renderModifier();
  });
}

function renderQuiz() {
  const item = quizItems[state.quizIndex % quizItems.length];
  const elapsed = Math.floor((Date.now() - state.quizStartedAt) / 1000);
  document.querySelector("#quizGame").innerHTML = `
    <div class="question-head"><div class="prompt-card"><strong>${item.q}</strong><span>Mixed exam-style concept question</span></div><div class="timer" id="quizTimer">${elapsed}s</div></div>
    <div class="option-grid">
      ${item.options.map((option, i) => `<button class="option-btn" type="button" data-index="${i}">${option}</button>`).join("")}
    </div>
    <div class="feedback" id="quizFeedback">Answer, then read the rationale.</div>
    <div class="game-footer"><span>${state.quizIndex + 1} / ${quizItems.length}</span><button class="small-action primary" type="button" id="nextQuiz">Next</button></div>
  `;
  document.querySelectorAll("#quizGame .option-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const correct = Number(btn.dataset.index) === item.answer;
      btn.classList.add(correct ? "correct" : "wrong");
      const fb = document.querySelector("#quizFeedback");
      fb.className = `feedback ${correct ? "good" : "bad"}`;
      fb.textContent = `${correct ? "Correct." : "Incorrect."} ${item.why}`;
      recordResult("quiz", correct);
    }, { once: true });
  });
  document.querySelector("#nextQuiz").addEventListener("click", () => {
    state.quizIndex = (state.quizIndex + 1) % quizItems.length;
    state.quizStartedAt = Date.now();
    renderQuiz();
  });
}

function renderScenario() {
  const scenario = scenarios[Math.floor(Date.now() / 60000) % scenarios.length];
  document.querySelector("#scenarioCard").innerHTML = `
    <h3>${scenario.title}</h3>
    <div class="chart-note">${scenario.note}</div>
    <p class="feedback">Work the chart in this order: reason for encounter, documented facts, code set, guideline, payer risk.</p>
  `;
  document.querySelector("#scenarioChecklist").innerHTML = `
    <h3>Coding Checklist</h3>
    ${scenario.checks.map((check, i) => `
      <label class="check-item">
        <input type="checkbox" data-scenario-check="${i}">
        <span>${check}</span>
      </label>
    `).join("")}
  `;
}

function renderGlossary() {
  const q = document.querySelector("#glossarySearch").value.trim().toLowerCase();
  const category = document.querySelector("#glossaryCategory").value;
  const items = glossary.filter(([term, def, cat]) => {
    const matchesText = !q || `${term} ${def}`.toLowerCase().includes(q);
    const matchesCategory = category === "all" || cat === category;
    return matchesText && matchesCategory;
  });
  document.querySelector("#glossaryList").innerHTML = items.map(([term, def, cat]) => `
    <article class="term-card">
      <strong>${term}</strong>
      <p>${def}</p>
      <span class="tag">${cat}</span>
    </article>
  `).join("") || `<article class="term-card"><strong>No matches</strong><p>Try a broader term like claim, denial, modifier, or CPT.</p></article>`;
}

function bindEvents() {
  document.querySelector(".nav-toggle").addEventListener("click", event => {
    const nav = document.querySelector("#navLinks");
    nav.classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(nav.classList.contains("open")));
  });

  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      state.selectedVisual = btn.dataset.visual;
      renderVisual();
    });
  });

  document.querySelector("#glossarySearch").addEventListener("input", renderGlossary);
  document.querySelector("#glossaryCategory").addEventListener("change", renderGlossary);
  document.querySelector("#resetProgress").addEventListener("click", () => {
    state.progress = { correct: 0, attempts: 0, streak: 0, games: {} };
    saveProgress();
  });
}

function init() {
  renderProgress();
  renderRoadmap();
  renderVisual();
  renderSorter();
  renderDenial();
  renderModifier();
  renderQuiz();
  renderScenario();
  renderGlossary();
  bindEvents();
  setInterval(() => {
    const timer = document.querySelector("#quizTimer");
    if (timer) timer.textContent = `${Math.floor((Date.now() - state.quizStartedAt) / 1000)}s`;
  }, 1000);
}

init();

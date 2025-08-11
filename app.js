// Fire Protection Readiness Self-Assessment (Demo)
// Single-file web component with 5-step wizard and scoring logic

const CURRENT_YEAR = new Date().getFullYear();

const GRADE_THRESHOLDS = [
  { letter: "A", min: 85 },
  { letter: "B", min: 70 },
  { letter: "C", min: 55 },
  { letter: "D", min: 40 },
  { letter: "F", min: -Infinity },
];

const UL_RULES = {
  Dry: { initial: 20, retest: 10 },
  ESFR: { initial: 20, retest: 10 },
  CMSA: { initial: 20, retest: 10 },
  FastResponse: { initial: 25, retest: 10 },
  Solder: { initial: 5, retest: 5 },
  Harsh: { initial: (isCR) => (isCR ? 10 : 5), retest: 5 },
  Other: { initial: 50, retest: 10 },
};

function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

function icon(name) {
  const paths = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z"/>',
    cog: '<path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm8.94 3.34-1.76-.29a7.04 7.04 0 0 0-.9-2.17l1.05-1.45a.9.9 0 0 0-.1-1.16l-1.6-1.6a.9.9 0 0 0-1.16-.1l-1.45 1.05c-.68-.4-1.41-.7-2.17-.9l-.29-1.76A.9.9 0 0 0 10.6 2H9.4a.9.9 0 0 0-.89.76l-.29 1.76c-.76.2-1.49.5-2.17.9L4.6 4.37a.9.9 0 0 0-1.16.1L1.84 6.06a.9.9 0 0 0-.1 1.16l1.05 1.45c-.4.68-.7 1.41-.9 2.17l-1.76.29A.9.9 0 0 0 0 12.6v1.2c0 .44.32.82.76.89l1.76.29c.2.76.5 1.49.9 2.17L2.37 18.6a.9.9 0 0 0 .1 1.16l1.6 1.6c.31.31.8.35 1.16.1l1.45-1.05c.68.4 1.41.7 2.17.9l.29 1.76c.07.44.45.76.89.76h1.2c.44 0 .82-.32.89-.76l.29-1.76c.76-.2 1.49-.5 2.17-.9l1.45 1.05c.36.25.85.21 1.16-.1l1.6-1.6a.9.9 0 0 0 .1-1.16l-1.05-1.45c.4-.68.7-1.41.9-2.17l1.76-.29c.44-.07.76-.45.76-.89v-1.2a.9.9 0 0 0-.76-.89Z"/>',
    clipboard: '<path d="M9 3h6v2h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2V3Zm1 0h4v2h-4V3Zm-1 8h8v2H9v-2Zm0 4h6v2H9v-2Z"/>',
    droplet: '<path d="M12 2s7 7.17 7 12.17A7 7 0 0 1 5 14.17C5 9.17 12 2 12 2Zm0 6.5c-2.2 2.32-3.5 4.07-3.5 5.67a3.5 3.5 0 0 0 7 0c0-1.6-1.3-3.35-3.5-5.67Z"/>',
    file: '<path d="M6 3h7l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 1.5V9h4.5L13 4.5Z"/>',
    trophy: '<path d="M7 3h10v2h2a2 2 0 0 1 2 2c0 3.87-3.13 7-7 7h-1a5 5 0 0 1-5-5V3Zm5 13a6 6 0 0 0 6-6V7h-2v3a4 4 0 0 1-4 4h-1a7 7 0 0 1-7-7V5H2v2a8 8 0 0 0 8 8h2Zm-6 2h12v2H6v-2Z"/>',
    warning: '<path d="M1 20h22L12 2 1 20Zm12-3h-2v2h2v-2Zm0-8h-2v6h2V9Z"/>',
    alert: '<path d="M12 2 1 20h22L12 2Zm1 15h-2v2h2v-2Zm0-8h-2v6h2V9Z"/>',
    check: '<path d="M9.5 16.5 5 12l1.5-1.5 3 3 7-7L18 8l-8.5 8.5Z"/>',
    clock: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm1 5h-2v6l5 3 1-1.73-4-2.27V7Z"/>',
    flame: '<path d="M12 2c2 3 1 5 1 5s2-1 4 1 2 5 0 8-5 4-5 4-3-1-5-4-2-6 0-8 4-1 4-1-1-2 1-5Z"/>',
  };
  const content = paths[name] || paths.file;
  return `<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">${content}</svg></span>`;
}

function prettyLabel(value) {
  if (typeof value !== 'string') return String(value);
  if (value === 'NotApplicable') return 'Not Applicable';
  if (value === 'NotDue') return 'Not Due';
  if (/^[A-Z0-9]+$/.test(value)) return value; // ESFR, CMSA, etc.
  return value
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .trim();
}

function determineGrade(score) {
  for (const g of GRADE_THRESHOLDS) {
    if (score >= g.min) return g.letter;
  }
  return "F";
}

function dueStatusForType(type, installYear, lastTestYear, isCorrosionResistant) {
  const rule = UL_RULES[type];
  if (!rule) return { status: "Unknown" };
  const initialYears = typeof rule.initial === "function" ? rule.initial(!!isCorrosionResistant) : rule.initial;
  const initialDueYear = Number(installYear) + initialYears;
  if (CURRENT_YEAR < initialDueYear) {
    return { status: "NotYetDue", initialDueYear };
  }
  const effectiveLast = lastTestYear ? Number(lastTestYear) : Number(installYear);
  const nextDueYear = effectiveLast + rule.retest;
  if (CURRENT_YEAR > nextDueYear) return { status: "Overdue", nextDueYear };
  return { status: "Current", nextDueYear };
}

function computeScore(model) {
  // Category scores
  let testingScore = 40; // UL testing currency
  let fitScore = 20; // Hazard fit
  let itmScore = 25; // NFPA 25 ITM
  let waterOpsScore = 10; // Water supply & ops
  let docsTrainingScore = 5; // Docs & training

  const recommendations = [];

  // Step 2: Systems & age → testing currency
  const systems = model.systems || [];
  let testingDeductions = 0;
  for (const s of systems) {
    const status = dueStatusForType(s.sprinklerType, s.installYear, s.lastLabTestYear, s.isCorrosionResistant);
    if (status.status === "Overdue") {
      testingDeductions += 8;
      recommendations.push({
        title: `Overdue: ${s.sprinklerType} sprinkler sample testing`,
        link: "/services/sprinkler-sample-testing",
        detail: `Testing was due by ${status.nextDueYear ?? status.initialDueYear}`,
      });
    } else if (status.status === "Current") {
      testingDeductions += 2;
    }
  }
  testingScore = clamp(testingScore - testingDeductions, 0, 40);

  // System-to-hazard fit
  const highPiled = Number(model.facility?.highestStorageHeightFt || 0) > 25;
  const hasESFRorCMSA = systems.some(s => s.sprinklerType === "ESFR" || s.sprinklerType === "CMSA");
  if (highPiled && !hasESFRorCMSA) {
    fitScore -= 10;
    recommendations.push({
      title: "High-piled storage without ESFR/CMSA coverage",
      link: "/products/esfr-sprinklers",
      detail: "Consider ESFR/CMSA design for storage over 25 ft.",
    });
  }

  const flammables = model.facility?.flammables || "None";
  const foam = model.foam?.present || "NotApplicable";
  const significantFlammables = flammables === "Significant";
  if (significantFlammables && foam !== "AllAreas") {
    fitScore -= 10;
    recommendations.push({
      title: "Flammable liquids without full foam coverage",
      link: "/products/foam-systems",
      detail: "Provide foam protection in all applicable areas.",
    });
  }

  const hasHarsh = systems.some(s => s.sprinklerType === "Harsh");
  const harshNotCR = systems.some(s => s.sprinklerType === "Harsh" && !s.isCorrosionResistant);
  if (hasHarsh && harshNotCR) {
    fitScore -= 5;
    recommendations.push({
      title: "Harsh environment sprinklers not corrosion-resistant",
      link: "/products/corrosion-resistant-sprinklers",
      detail: "Use listed corrosion-resistant sprinklers in harsh areas.",
    });
  }
  fitScore = clamp(fitScore, 0, 20);

  // ITM (Step 3)
  const itm = model.itm || {};
  itmScore = 0;
  itmScore += itm.quarterlyInspections === "Yes" ? 8 : itm.quarterlyInspections === "Partial" ? 4 : 0;
  itmScore += itm.annualFunctionalTests === "Yes" ? 8 : itm.annualFunctionalTests === "Partial" ? 4 : 0;
  itmScore += itm.fiveYearInternal === "Yes" || itm.fiveYearInternal === "NotDue" ? 5 : itm.fiveYearInternal === "Unknown" ? 2 : 0;
  itmScore += itm.impairmentPlan === "Yes" ? 4 : itm.impairmentPlan === "Some" ? 2 : 0;
  if ((itm.quarterlyInspections === "No") || (itm.annualFunctionalTests === "No") || (itm.fiveYearInternal === "No")) {
    recommendations.push({
      title: "Gaps in NFPA 25 inspections/testing",
      link: "/services/nfpa25-inspections",
      detail: "Schedule required inspections and functional tests.",
    });
  }
  itmScore = clamp(itmScore, 0, 25);

  // Water supply & operations (Step 4)
  const water = model.waterOps || {};
  waterOpsScore = 0;
  waterOpsScore += water.lastSupplyTest === "<=1" ? 5 : water.lastSupplyTest === "1-5" ? 3 : 0;
  waterOpsScore += water.impairments === "None" ? 3 : water.impairments === "1-2" ? 1 : 0;
  waterOpsScore += water.clearance === "Yes" ? 2 : water.clearance === "Most" ? 1 : 0;
  if (water.lastSupplyTest === ">5" || water.lastSupplyTest === "Unknown") {
    recommendations.push({
      title: "Water supply test overdue",
      link: "/services/water-supply-testing",
      detail: "Conduct a current flow test to verify available water.",
    });
  }
  if (water.clearance === "Frequent") {
    recommendations.push({
      title: "Storage too close to sprinklers",
      link: "/resources/clearance-guide",
      detail: "Maintain 18-inch minimum clearance under sprinklers.",
    });
  }
  waterOpsScore = clamp(waterOpsScore, 0, 10);

  // Documentation & training (Step 5)
  const dt = model.docsTraining || {};
  docsTrainingScore = 0;
  docsTrainingScore += dt.asBuilts === "Yes" ? 2 : dt.asBuilts === "Partial" ? 1 : 0;
  docsTrainingScore += dt.spares === "Yes" ? 2 : dt.spares === "Partial" ? 1 : 0;
  docsTrainingScore += dt.training === "Yes" ? 1 : dt.training === "Some" ? 0.5 : 0;
  if (dt.spares !== "Yes") {
    recommendations.push({
      title: "Missing spares and wrenches",
      link: "/products/spare-sprinkler-kits",
      detail: "Maintain spare sprinklers and proper wrenches per NFPA 13.",
    });
  }
  docsTrainingScore = clamp(docsTrainingScore, 0, 5);

  const total = Math.round((testingScore + fitScore + itmScore + waterOpsScore + docsTrainingScore) * 10) / 10;
  const grade = determineGrade(total);

  return {
    total,
    grade,
    categories: {
      testingScore,
      fitScore,
      itmScore,
      waterOpsScore,
      docsTrainingScore,
    },
    recommendations,
  };
}

function computeRiskFlags(model) {
  const flags = [];
  const systems = model.systems || [];
  const highPiled = Number(model.facility?.highestStorageHeightFt || 0) > 25;
  const hasESFRorCMSA = systems.some(s => s.sprinklerType === "ESFR" || s.sprinklerType === "CMSA");
  if (highPiled && !hasESFRorCMSA) {
    flags.push({ level: "warning", text: "High-piled storage without ESFR/CMSA" });
  }
  const significantFlammables = (model.facility?.flammables || "None") === "Significant";
  const foam = model.foam?.present || "NotApplicable";
  if (significantFlammables && foam !== "AllAreas") {
    flags.push({ level: "warning", text: "Flammable liquids without full foam coverage" });
  }
  const harshNotCR = systems.some(s => s.sprinklerType === "Harsh" && !s.isCorrosionResistant);
  if (harshNotCR) {
    flags.push({ level: "warning", text: "Harsh environment sprinklers not corrosion-resistant" });
  }
  const overdueCount = systems.reduce((n, s) => {
    const st = dueStatusForType(s.sprinklerType, s.installYear, s.lastLabTestYear, s.isCorrosionResistant);
    return n + (st.status === "Overdue" ? 1 : 0);
  }, 0);
  if (overdueCount > 0) {
    flags.push({ level: "danger", text: `${overdueCount} sprinkler type(s) overdue for sample testing` });
  }
  return flags;
}

function defaultModel() {
  return {
    facility: {
      type: "Warehouse",
      highestStorageHeightFt: 12,
      flammables: "None", // None | Small | Significant
    },
    systems: [],
    foam: { present: "NotApplicable" }, // NotApplicable | No | SomeAreas | AllAreas
    itm: {
      quarterlyInspections: "Partial",
      annualFunctionalTests: "Partial",
      fiveYearInternal: "Unknown", // Yes | NotDue | No | Unknown
      impairmentPlan: "Some",
    },
    waterOps: {
      lastSupplyTest: "1-5", // <=1 | 1-5 | >5 | Unknown
      impairments: "None", // None | 1-2 | 3+
      clearance: "Most", // Yes | Most | Frequent
    },
    docsTraining: {
      asBuilts: "Partial",
      spares: "Partial",
      training: "Some",
    },
  };
}

class FireAssessmentWizard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.model = defaultModel();
    this.step = 0; // 0..4, then 5 = results
  }

  connectedCallback() { this.render(); }

  setModel(partial) {
    this.model = { ...this.model, ...partial };
    this.render();
  }

  addSystem() {
    this.model.systems.push({ sprinklerType: "ESFR", installYear: CURRENT_YEAR - 10, lastLabTestYear: CURRENT_YEAR - 2 });
    this.render();
  }

  removeSystem(index) {
    this.model.systems.splice(index, 1);
    this.render();
  }

  next() {
    if (this.step < 5) this.step += 1;
    this.render();
  }
  prev() {
    if (this.step > 0) this.step -= 1;
    this.render();
  }

  updateFacility(key, value) {
    this.model.facility = { ...this.model.facility, [key]: value };
    this.render();
  }
  updateFoam(value) { this.model.foam = { present: value }; this.render(); }
  updateITM(key, value) { this.model.itm = { ...this.model.itm, [key]: value }; this.render(); }
  updateWaterOps(key, value) { this.model.waterOps = { ...this.model.waterOps, [key]: value }; this.render(); }
  updateDocs(key, value) { this.model.docsTraining = { ...this.model.docsTraining, [key]: value }; this.render(); }

  updateSystem(index, key, value) {
    const copy = [...this.model.systems];
    copy[index] = { ...copy[index], [key]: value };
    this.model.systems = copy;
    this.render();
  }

  renderProgress() {
    const steps = [
      { label: 'Facility', icon: 'home' },
      { label: 'Systems', icon: 'cog' },
      { label: 'ITM', icon: 'clipboard' },
      { label: 'Water', icon: 'droplet' },
      { label: 'Docs', icon: 'file' },
    ];
    const row = steps.map((s, i) => {
      const cls = i < this.step ? 'progress-step done' : i === this.step ? 'progress-step active' : 'progress-step';
      return `<div class="${cls}">${icon(s.icon)} <span>${s.label}</span></div>`;
    }).join('');
    return `<div class="progress">${row}</div>`;
  }

  renderStep() {
    switch (this.step) {
      case 0: return this.renderFacilityStep();
      case 1: return this.renderSystemsStep();
      case 2: return this.renderITMStep();
      case 3: return this.renderWaterOpsStep();
      case 4: return this.renderDocsTrainingStep();
      case 5: return this.renderResults();
      default: return "";
    }
  }

  renderFacilityStep() {
    const f = this.model.facility;
    return `
      <header>
        <h2 class="step-title">${icon('home')} Step 1 · Facility profile</h2>
        <p class="step-help">Tell us about your operations and storage to calibrate recommendations.</p>
      </header>
      <div class="content">
        <div class="row">
          <div>
            <label>Facility type</label>
            <select onchange="this.getRootNode().host.updateFacility('type', this.value)">
              ${["Manufacturing","Warehouse","ColdStorage","FlammableLiquids","Other"].map(v => `<option value="${v}" ${f.type===v?"selected":""}>${prettyLabel(v)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label>Highest storage height (ft)</label>
            <input type="number" min="0" max="60" value="${f.highestStorageHeightFt}" oninput="this.getRootNode().host.updateFacility('highestStorageHeightFt', Number(this.value||0))" />
          </div>
        </div>
        <div class="row">
          <div>
            <label>Flammable/combustible liquids present?</label>
            <select onchange="this.getRootNode().host.updateFacility('flammables', this.value)">
              ${["None","Small","Significant"].map(v => `<option value="${v}" ${f.flammables===v?"selected":""}>${v}</option>`).join("")}
            </select>
          </div>
          <div>
            <label>Foam fire protection coverage<span class="inline-tip">If applicable</span></label>
            <select onchange="this.getRootNode().host.updateFoam(this.value)">
              ${["NotApplicable","No","SomeAreas","AllAreas"].map(v => `<option value="${v}" ${this.model.foam.present===v?"selected":""}>${prettyLabel(v)}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
    `;
  }

  renderSystemsStep() {
    const rows = this.model.systems.map((s, i) => {
      const typeOptions = ["Dry","ESFR","CMSA","FastResponse","Solder","Harsh","Other"].map(v => `<option value="${v}" ${s.sprinklerType===v?"selected":""}>${prettyLabel(v)}</option>`).join("");
      const status = dueStatusForType(s.sprinklerType, s.installYear, s.lastLabTestYear, s.isCorrosionResistant);
      const pill = status.status === "Overdue" ? `<span class=\"pill danger\">${icon('alert')} Overdue</span>`
        : status.status === "Current" ? `<span class=\"pill good\">${icon('check')} Current</span>`
        : status.status === "NotYetDue" ? `<span class=\"pill\">${icon('clock')} Not yet due</span>`
        : `<span class="pill">Unknown</span>`;
      const crToggle = s.sprinklerType === "Harsh" ? `
        <label>Corrosion-resistant listed?</label>
        <select onchange="this.getRootNode().host.updateSystem(${i}, 'isCorrosionResistant', this.value==='true')">
          <option value="true" ${s.isCorrosionResistant?"selected":""}>Yes</option>
          <option value="false" ${!s.isCorrosionResistant?"selected":""}>No</option>
        </select>
      ` : '';
      return `
        <div class="breakdown item">
          <div class="row">
            <div>
              <label>Sprinkler type</label>
              <select onchange="this.getRootNode().host.updateSystem(${i}, 'sprinklerType', this.value)">${typeOptions}</select>
            </div>
            <div>
              <label>Installation year</label>
              <input type="number" min="1950" max="${CURRENT_YEAR}" value="${s.installYear||''}" oninput="this.getRootNode().host.updateSystem(${i}, 'installYear', Number(this.value||${CURRENT_YEAR}))" />
            </div>
          </div>
          <div class="row">
            <div>
              <label>Last sample lab test year</label>
              <input type="number" min="1950" max="${CURRENT_YEAR}" value="${s.lastLabTestYear||''}" oninput="this.getRootNode().host.updateSystem(${i}, 'lastLabTestYear', this.value?Number(this.value):null)" />
            </div>
            <div>
              <label>Status</label>
              <div>${pill}</div>
            </div>
          </div>
          ${crToggle}
          <div style="text-align:right; margin-top:8px;">
            <button class="btn ghost" onclick="this.getRootNode().host.removeSystem(${i})">Remove</button>
          </div>
        </div>
      `;
    }).join("");

    const flags = computeRiskFlags(this.model);
    const flagsRow = flags.length ? `
        <div style=\"margin: 8px 0 16px;\"> 
          ${flags.map(f => `<span class=\"pill ${f.level==='danger'?'danger':'warning'}\">${icon(f.level==='danger'?'alert':'warning')} ${f.text}</span>`).join(" ")}
        </div>
      ` : '';

    return `
      <header>
        <h2 class="step-title">${icon('cog')} Step 2 · Systems and age</h2>
        <p class="step-help">Add each sprinkler type present and its installation/test timeline.</p>
      </header>
      <div class="content">
        <div style="margin-bottom:10px;">
          <button class="btn primary" onclick="this.getRootNode().host.addSystem()">Add sprinkler type</button>
          <span class="inline-tip">Include Dry, ESFR, CMSA, Fast Response, Solder, Harsh, or Other.</span>
        </div>
        ${flagsRow}
        ${rows || '<div class="muted">No systems added yet.</div>'}
      </div>
    `;
  }

  renderITMStep() {
    const it = this.model.itm;
    const opt = (v, cur) => `<option value="${v}" ${cur===v?"selected":""}>${v}</option>`;
    return `
      <header>
        <h2 class="step-title">${icon('clipboard')} Step 3 · Inspection, Testing, Maintenance</h2>
        <p class="step-help">NFPA 25 program status for the last 12 months.</p>
      </header>
      <div class="content">
        <div class="row">
          <div>
            <label>Quarterly sprinkler inspections documented</label>
            <select onchange="this.getRootNode().host.updateITM('quarterlyInspections', this.value)">
              ${["Yes","Partial","No"].map(v => `<option value="${v}" ${it.quarterlyInspections===v?"selected":""}>${prettyLabel(v)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label>Annual functional tests (waterflow, main drain)</label>
            <select onchange="this.getRootNode().host.updateITM('annualFunctionalTests', this.value)">
              ${["Yes","Partial","No"].map(v => `<option value="${v}" ${it.annualFunctionalTests===v?"selected":""}>${prettyLabel(v)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="row">
          <div>
            <label>Five-year internal pipe inspection</label>
            <select onchange="this.getRootNode().host.updateITM('fiveYearInternal', this.value)">
              ${["Yes","NotDue","No","Unknown"].map(v => `<option value="${v}" ${it.fiveYearInternal===v?"selected":""}>${prettyLabel(v)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label>Formal impairment plan</label>
            <select onchange="this.getRootNode().host.updateITM('impairmentPlan', this.value)">
              ${["Yes","Some","No"].map(v => opt(v, it.impairmentPlan)).join("")}
            </select>
          </div>
        </div>
      </div>
    `;
  }

  renderWaterOpsStep() {
    const w = this.model.waterOps;
    const opt = (v, cur, label) => `<option value="${v}" ${cur===v?"selected":""}>${label}</option>`;
    return `
      <header>
        <h2 class="step-title">${icon('droplet')} Step 4 · Water supply and operations</h2>
        <p class="step-help">Basic water supply recency and operational practices.</p>
      </header>
      <div class="content">
        <div class="row">
          <div>
            <label>Last water supply/flow test</label>
            <select onchange="this.getRootNode().host.updateWaterOps('lastSupplyTest', this.value)">
              ${[
                ["<=1","≤ 1 year"],
                ["1-5","1–5 years"],
                [">5","> 5 years"],
                ["Unknown","Unknown"],
              ].map(([v,l]) => opt(v, w.lastSupplyTest, prettyLabel(l))).join("")}
            </select>
          </div>
          <div>
            <label>Unplanned impairments >4h in last 12 months</label>
            <select onchange="this.getRootNode().host.updateWaterOps('impairments', this.value)">
              ${["None","1-2","3+"].map(v => opt(v, w.impairments, prettyLabel(v))).join("")}
            </select>
          </div>
        </div>
        <div class="row">
          <div>
            <label>18-inch clearance under sprinklers maintained</label>
            <select onchange="this.getRootNode().host.updateWaterOps('clearance', this.value)">
              ${[
                ["Yes","Yes"],
                ["Most","Most areas"],
                ["Frequent","Frequent obstructions"],
              ].map(([v,l]) => opt(v, w.clearance, prettyLabel(l))).join("")}
            </select>
          </div>
        </div>
      </div>
    `;
  }

  renderDocsTrainingStep() {
    const d = this.model.docsTraining;
    const opt = (v, cur) => `<option value="${v}" ${cur===v?"selected":""}>${v}</option>`;
    return `
      <header>
        <h2 class="step-title">${icon('file')} Step 5 · Documentation and training</h2>
        <p class="step-help">Simple checks that improve reliability and response.</p>
      </header>
      <div class="content">
        <div class="row">
          <div>
            <label>Up-to-date as-builts, data sheets, valve lists</label>
            <select onchange="this.getRootNode().host.updateDocs('asBuilts', this.value)">
              ${["Yes","Partial","No"].map(v => opt(v, d.asBuilts)).join("")}
            </select>
          </div>
          <div>
            <label>Spare sprinklers and correct wrenches per NFPA 13</label>
            <select onchange="this.getRootNode().host.updateDocs('spares', this.value)">
              ${["Yes","Partial","No"].map(v => opt(v, d.spares)).join("")}
            </select>
          </div>
        </div>
        <div class="row">
          <div>
            <label>Staff trained for valves and alarm response</label>
            <select onchange="this.getRootNode().host.updateDocs('training', this.value)">
              ${["Yes","Some","No"].map(v => `<option value="${v}" ${d.training===v?"selected":""}>${prettyLabel(v)}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
    `;
  }

  renderResults() {
    const result = computeScore(this.model);
    const cls = `score ${result.grade}`;
    const cat = result.categories;
    const top3 = [...result.recommendations].slice(0, 3);
    const products = [
      {
        name: 'Viking ESFR K-25.2 Sprinkler',
        icon: 'flame',
        desc: 'High-piled storage performance to improve hazard fit and protection levels.',
        href: '/products/viking-esfr-k25',
        primary: true,
      },
      {
        name: 'Corrosion-Resistant Sprinklers + Wrench Kit',
        icon: 'cog',
        desc: 'Swap harsh-area heads and keep the correct wrench on site for faster maintenance.',
        href: '/products/viking-corrosion-resistant-kit',
        primary: false,
      },
      {
        name: 'Foam System Package',
        icon: 'droplet',
        desc: 'Protect flammable liquid areas; align with best practices and improve readiness.',
        href: '/products/foam-system-package',
        primary: false,
      },
    ];
    return `
      <header>
        <h2 class="step-title">${icon('trophy')} Your results</h2>
        <p class="step-help">Your Fire Protection Readiness Grade and top actions.</p>
      </header>
      <div class="content result">
        <div class="${cls}">${result.grade} (${result.total}/100)</div>
        <div class="breakdown">
          <div class="item"><div class="label">Testing vs UL</div><div class="value">${cat.testingScore}/40</div></div>
          <div class="item"><div class="label">Fit to hazards</div><div class="value">${cat.fitScore}/20</div></div>
          <div class="item"><div class="label">ITM</div><div class="value">${cat.itmScore}/25</div></div>
          <div class="item"><div class="label">Water & ops</div><div class="value">${cat.waterOpsScore}/10</div></div>
          <div class="item"><div class="label">Docs & training</div><div class="value">${cat.docsTrainingScore}/5</div></div>
        </div>
        <div class="recommendations">
          ${top3.length ? top3.map(r => `
            <div class="rec">
              <div class="title">${r.title}</div>
              <div class="muted">${r.detail || ''}</div>
              <a class="link" href="${r.link}">Learn more</a>
            </div>
          `).join("") : '<div class="muted">No critical recommendations detected.</div>'}
        </div>
        <div>
          <h3 class="step-title" style="margin-top:8px;">${icon('flame')} Recommended products to raise your score</h3>
          <div class="products-grid">
            ${products.map(p => `
              <div class="product-card">
                <div class="product-head">${icon(p.icon)} <span>${p.name}</span></div>
                <div class="product-desc">${p.desc}</div>
                <a class="product-cta ${p.primary?'primary':''}" href="${p.href}">${p.primary?'Buy now':'View product'}</a>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="actions">
          <a class="btn ghost" href="/services/inspection-testing">Schedule an NFPA 25 inspection</a>
          <a class="btn ghost" href="/contact/sales">Talk to a fire protection specialist</a>
          <button class="btn primary" onclick="this.getRootNode().host.step=0; this.getRootNode().host.render();">Start over</button>
        </div>
      </div>
    `;
  }

  render() {
    const disablePrev = this.step === 0;
    const nextLabel = this.step < 4 ? "Next" : this.step === 4 ? "See results" : "Restart";
    const actions = this.step <= 4 ? `
      <div class="actions">
        <button class="btn ghost" ${disablePrev?"disabled":""} onclick="this.getRootNode().host.prev()">Back</button>
        <button class="btn primary" onclick="this.getRootNode().host.next()">${nextLabel}</button>
      </div>
    ` : '';

    // Ensure the progress bar is visibly filled on step 1 (min 5%)
    const progressPercent = Math.min(100, Math.max(5, Math.round((this.step / 5) * 100)));
    this.shadowRoot.innerHTML = `
      <style>${document.querySelector('link[href$="styles.css"]').sheet ? '' : ''}</style>
      <div class="progress-wrap">
        <div class="progress-bar"><div class="fill" style="width: ${progressPercent}%"></div></div>
      </div>
      ${this.renderProgress()}
      <section class="wizard">
        ${this.renderStep()}
        ${actions}
      </section>
    `;
    // Adopt shared stylesheet (constructable stylesheets not used for wide support)
    const existing = this.shadowRoot.querySelector('link[rel="stylesheet"]');
    if (!existing) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = './styles.css';
      this.shadowRoot.prepend(link);
    }
  }
}

customElements.define('fire-assessment-wizard', FireAssessmentWizard);

// Expose helpers for testing in console
window.__assessment = { computeScore, dueStatusForType, CURRENT_YEAR };



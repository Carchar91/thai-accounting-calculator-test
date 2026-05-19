const VAT_RATE = 0.07;

const MONTHLY_BANDS = [
  { min: 1, max: 50, thb: 15000, usd: 469, label: "1-50 transactions" },
  { min: 51, max: 100, thb: 20000, usd: 625, label: "51-100 transactions" },
  { min: 101, max: 150, thb: 25000, usd: 781, label: "101-150 transactions" },
  { min: 151, max: 200, thb: 30000, usd: 938, label: "151-200 transactions" },
  { min: 201, max: 300, thb: 40000, usd: 1250, label: "201-300 transactions" },
  { min: 301, max: 400, thb: 50000, usd: 1563, label: "301-400 transactions" },
  { min: 401, max: 600, thb: 65000, usd: 2031, label: "401-600 transactions" },
  { min: 601, max: 800, thb: 75000, usd: 2344, label: "601-800 transactions" },
  { min: 801, max: 1000, thb: 90000, usd: 2813, label: "801-1,000 transactions" },
];

const AUDIT_BANDS = {
  zero: { label: "Zero income", thb: 25000, usd: 781, mode: "fixed" },
  up_to_1m: { label: "Up to 1 million THB", thb: 30000, usd: 938, mode: "fixed" },
  "1m_to_5m": { label: "1+ million to 5 million THB", thb: 35000, usd: 1094, mode: "fixed" },
  "5m_to_10m": { label: "5+ million to 10 million THB", thb: 40000, usd: 1250, mode: "fixed" },
  "10m_to_15m": { label: "10+ million to 15 million THB", thb: 60000, usd: 1875, mode: "fixed" },
  "15m_to_20m": { label: "15+ million to 20 million THB", thb: 70000, usd: 2188, mode: "fixed" },
  "20m_to_30m": { label: "20+ million to 30 million THB", thb: 80000, usd: 2500, mode: "fixed" },
  "30m_to_50m": { label: "30+ million to 50 million THB", thb: 90000, usd: 2813, mode: "fixed" },
  "50m_to_70m": { label: "50+ million to 70 million THB", thb: 100000, usd: 3125, mode: "fixed" },
  "70m_to_100m": { label: "70+ million to 100 million THB", thb: 155000, usd: 4844, mode: "fixed" },
  "100m_to_200m": { label: "100+ million to 200 million THB", thb: 300000, usd: 9375, mode: "fixed" },
  "200m_to_300m": { label: "200+ million to 300 million THB", thb: 400000, usd: 12500, mode: "fixed" },
  more_than_300m: { label: "More than 300 million THB", usd: 0, mode: "custom" },
};

const CORPORATE_SERVICES = {
  incorporation: { label: "Company incorporation", usd: 2000, mode: "fixed", note: "Turnkey setup" },
  registeredOffice: { label: "Registered office", usd: 2000, mode: "from", note: "Annual service" },
  virtualOffice: { label: "Virtual office assistance", usd: 1000, mode: "fixed", note: "Annual service" },
  structuralChange: { label: "Directors / shareholders change", usd: 800, mode: "fixed" },
  taxResidency: { label: "Tax residency certificate: English request", usd: 400, mode: "fixed" },
};

const LEGALIZATION_ROUTES = {
  corporateDocs: { label: "Corporate documents", usd: 300, mode: "from" },
  certifiedTranslation: { label: "Certified translation", usd: 300, mode: "from" },
  notarizedTranslation: { label: "Notarized translation", usd: 500, mode: "from" },
  fullLegalization: { label: "Full legalization package", usd: 2000, mode: "from" },
  mofaReady: { label: "MOFA + local consulate for ready documents", usd: 400, mode: "fixed" },
  nonStandard: { label: "Non-standard embassy / consular route", usd: 0, mode: "custom" },
};

const CONSULTING_SERVICES = {
  reduceCosts: { label: "Reduce costs", usd: 2000, mode: "from", note: "5-10 working days" },
  newMarket: { label: "New market entry", usd: 5000, mode: "fixed", note: "7-14 working days" },
  dueDiligence: { label: "Due diligence", usd: 2000, mode: "from", note: "5-30 working days" },
  structureStrategy: { label: "Structure and strategy", usd: 3000, mode: "fixed", note: "3-7 working days" },
  bankUrgent: { label: "Urgent stuck payment issue", usd: 500, mode: "fixed", note: "1 working day" },
  bankComplex: { label: "Complex bank / compliance case", usd: 0, mode: "custom" },
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const STEPS = [
  { id: "monthly", title: "Monthly accounting", next: "Year-end" },
  { id: "annual", title: "Year-end report and audit", next: "Company" },
  { id: "corporate", title: "Company and advisory services", next: "Review" },
  { id: "review", title: "Review your estimate", next: "Request quote" },
];

let currentStepIndex = 0;

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const thbMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
});

function valueNumber(selector, fallback = 0) {
  const value = Number($(selector).value);
  return Number.isFinite(value) ? value : fallback;
}

function checked(selector) {
  return $(selector).checked;
}

function sanitizeInt(value, min, max = Infinity) {
  const numeric = Math.round(Number(value));
  if (!Number.isFinite(numeric)) return min;
  return Math.max(min, Math.min(max, numeric));
}

function getFxRate() {
  return Math.max(1, valueNumber("#fxRate", 32));
}

function formatUsd(value, prefix = "") {
  return `${prefix}${money.format(Math.round(value))}`;
}

function formatThbFromUsd(value, prefix = "") {
  return `${prefix}${thbMoney.format(Math.round(value * getFxRate()))} reference`;
}

function priceImpactText(usd, { mode = "fixed", period = "" } = {}) {
  if (mode === "custom") return "Custom quote";
  const prefix = mode === "from" ? "From +" : "+";
  return `${prefix}${money.format(Math.round(usd))}${period} before VAT | ${prefix}${money.format(totalWithVat(usd))}${period} incl. VAT`;
}

function priceImpactMarkup(usd, { mode = "fixed", period = "" } = {}) {
  if (mode === "custom") return "<strong>Custom quote</strong>";
  const prefix = mode === "from" ? "From +" : "+";
  return `
    <strong>${prefix}${money.format(Math.round(usd))}${period} <span>before VAT</span></strong>
    <small>${prefix}${money.format(totalWithVat(usd))}${period} incl. VAT</small>
  `;
}

function vatOf(subtotal) {
  return Math.round(subtotal * VAT_RATE);
}

function totalWithVat(subtotal) {
  return subtotal + vatOf(subtotal);
}

function line(label, usd, mode = "fixed", note = "") {
  return { label, usd, mode, note };
}

function emptyBlock(title) {
  return { title, enabled: false, lines: [], customItems: [], subtotal: 0, vat: 0, total: 0, from: false };
}

function makeBlock(title, lines, customItems = []) {
  const subtotal = lines.reduce((sum, item) => sum + item.usd, 0);
  const vat = vatOf(subtotal);
  const from = lines.some((item) => item.mode === "from");
  return {
    title,
    enabled: lines.length > 0 || customItems.length > 0,
    lines,
    customItems,
    subtotal,
    vat,
    total: subtotal + vat,
    from,
  };
}

function getMonthlyBand(transactions) {
  if (transactions > 1000) return null;
  return MONTHLY_BANDS.find((band) => transactions >= band.min && transactions <= band.max) || MONTHLY_BANDS[0];
}

function renderPriceBadges() {
  $$("[data-price-usd]").forEach((element) => {
    const usd = Number(element.dataset.priceUsd);
    const mode = element.dataset.priceMode || "fixed";
    const period = element.dataset.pricePeriod || "";
    if (!Number.isFinite(usd)) return;
    element.innerHTML = priceImpactMarkup(usd, { mode, period });
  });
}

function setPriceNote(selector, text, custom = false) {
  const element = $(selector);
  if (!element) return;
  element.textContent = text;
  element.classList.toggle("custom", custom);
}

function renderDynamicPriceNotes() {
  const transactions = sanitizeInt($("#transactions").value, 1, 100000);
  const employees = sanitizeInt($("#employees").value, 0, 10000);
  const fiscalYears = sanitizeInt($("#fiscalYears").value, 1, 5);
  const backlogYears = sanitizeInt($("#backlogYears").value, 1, 5);
  const monthlyBand = getMonthlyBand(transactions);
  const auditBand = AUDIT_BANDS[$("#revenueBand").value] || AUDIT_BANDS.zero;
  const route = LEGALIZATION_ROUTES[$("#legalizationRoute").value];

  if (monthlyBand) {
    setPriceNote(
      "#transactionPriceNote",
      `Monthly base: ${priceImpactText(monthlyBand.usd, { period: "/mo" })}`,
    );
  } else {
    setPriceNote("#transactionPriceNote", "Monthly base: Custom quote above 1,000 transactions", true);
  }

  if (employees > 0) {
    const blocks = Math.ceil(employees / 5);
    const payrollFee = blocks * 100;
    setPriceNote(
      "#payrollPriceNote",
      `Payroll added: ${priceImpactText(payrollFee, { period: "/mo" })}`,
    );
  } else {
    setPriceNote("#payrollPriceNote", "Payroll: $0 while employees = 0");
  }

  const yearEndFee = fiscalYears * 800;
  setPriceNote(
    "#yearEndPriceNote",
    `Year-end report: ${priceImpactText(yearEndFee, { mode: "from" })}`,
  );

  if (auditBand.mode === "custom") {
    setPriceNote("#auditPriceNote", "Annual audit: Custom quote above 300m THB revenue", true);
  } else {
    setPriceNote(
      "#auditPriceNote",
      `Audit band: ${priceImpactText(auditBand.usd * fiscalYears)}`,
    );
  }

  setPriceNote(
    "#catchUpPriceNote",
    `Catch-up: ${priceImpactText(backlogYears * 1000, { mode: "from" })}`,
  );

  if (!route) {
    setPriceNote("#legalizationPriceNote", "Selected route: $0");
  } else if (route.mode === "custom") {
    setPriceNote("#legalizationPriceNote", "Selected route: Custom quote", true);
  } else {
    setPriceNote(
      "#legalizationPriceNote",
      `Selected route: ${priceImpactText(route.usd, { mode: route.mode })}`,
    );
  }
}

function calculateMonthly() {
  if (!checked("#monthlyEnabled")) return emptyBlock("Monthly accounting");

  const transactions = sanitizeInt($("#transactions").value, 1, 100000);
  const employees = sanitizeInt($("#employees").value, 0, 10000);
  const band = getMonthlyBand(transactions);
  const lines = [];
  const customItems = [];

  if (band) {
    lines.push(
      line(
        `Monthly accounting base: ${band.label}`,
        band.usd,
        "fixed",
        `${thbMoney.format(band.thb)} before VAT source band`,
      ),
    );
  } else {
    customItems.push("Monthly accounting base for more than 1,000 commercial transactions");
  }

  if (checked("#vatReporting")) {
    lines.push(line("VAT filing: PP.30", 100, "fixed", "Monthly VAT reporting"));
  }

  if (checked("#vendorWht")) {
    lines.push(line("Withholding tax on payments: PND3 / PND53", 100, "fixed", "Vendor, contractor, rent, or taxable service payments"));
  }

  if (employees > 0) {
    const payrollBlocks = Math.ceil(employees / 5);
    lines.push(
      line(
        `Payroll, PND1, and social security: ${payrollBlocks} block${payrollBlocks === 1 ? "" : "s"}`,
        payrollBlocks * 100,
        "fixed",
        "Each block covers up to 5 workers",
      ),
    );
  }

  const rushEnabled = checked("#rushHandling") && lines.length > 0;
  if (rushEnabled) {
    const rushBase = lines.reduce((sum, item) => sum + item.usd, 0);
    lines.push(line("Rush / late documents surcharge", Math.round(rushBase * 0.3), "fixed", "Internal manager flag"));
  }

  return makeBlock("Monthly accounting", lines, customItems);
}

function calculateAnnual() {
  if (!checked("#annualEnabled")) return emptyBlock("Annual accounting and audit");

  const fiscalYears = sanitizeInt($("#fiscalYears").value, 1, 5);
  const catchUpNeeded = checked("#catchUpNeeded");
  const backlogYears = catchUpNeeded ? sanitizeInt($("#backlogYears").value, 1, 5) : 0;
  const auditBand = AUDIT_BANDS[$("#revenueBand").value] || AUDIT_BANDS.zero;
  const lines = [
    line(
      `Year-end financial statements: ${fiscalYears} fiscal year${fiscalYears === 1 ? "" : "s"}`,
      800 * fiscalYears,
      "from",
      "Accounting report / financial statements",
    ),
  ];
  const customItems = [];

  if (auditBand.mode === "custom") {
    customItems.push(`Annual audit for ${auditBand.label}`);
  } else {
    lines.push(
      line(
        `Annual audit: ${auditBand.label}`,
        auditBand.usd * fiscalYears,
        "fixed",
        `${thbMoney.format(auditBand.thb)} before VAT per fiscal year`,
      ),
    );
  }

  if (catchUpNeeded) {
    lines.push(
      line(
        `Catch-up accounting review: ${backlogYears} year${backlogYears === 1 ? "" : "s"}`,
        backlogYears * 1000,
        "from",
        "Review / reconstruction before year-end work",
      ),
    );
  }

  return makeBlock("Annual accounting and audit", lines, customItems);
}

function calculateCorporate() {
  const lines = [];
  const customItems = [];

  $$("[data-corporate]").forEach((input) => {
    if (!input.checked) return;
    const service = CORPORATE_SERVICES[input.dataset.corporate];
    if (service) lines.push(line(service.label, service.usd, service.mode, service.note || ""));
  });

  if (checked("#companyReview")) {
    lines.push(line("Company review", 1000, "fixed", "Base review"));
    if (checked("#reviewFinancial")) {
      lines.push(line("Company review: financial add-on", 500, "fixed"));
    }
    if (checked("#reviewEnglish")) {
      lines.push(line("Company review: English version add-on", 500, "fixed"));
    }
  }

  const route = $("#legalizationRoute").value;
  if (route !== "none") {
    const service = LEGALIZATION_ROUTES[route];
    if (service?.mode === "custom") {
      customItems.push(service.label);
    } else if (service) {
      lines.push(line(service.label, service.usd, service.mode));
    }
  }

  return makeBlock("Corporate services", lines, customItems);
}

function calculateConsulting() {
  const lines = [];
  const customItems = [];

  $$("[data-consulting]").forEach((input) => {
    if (!input.checked) return;
    const service = CONSULTING_SERVICES[input.dataset.consulting];
    if (!service) return;
    if (service.mode === "custom") {
      customItems.push(service.label);
      return;
    }
    lines.push(line(service.label, service.usd, service.mode, service.note || ""));
  });

  return makeBlock("Consulting services", lines, customItems);
}

function statusLabel(block) {
  if (!block.enabled) return "Not selected";
  if (block.customItems.length > 0 && block.subtotal === 0) return "Custom quote";
  if (block.customItems.length > 0) return "Known + custom";
  if (block.from) return "Starting price";
  return "Fixed estimate";
}

function totalLabel(block) {
  if (!block.enabled) return "$0";
  const prefix = block.from ? "From " : "";
  return formatUsd(block.total, prefix);
}

function topAmountLabel({ enabled, total, from, customItems }) {
  if (!enabled) return "$0";
  if (customItems.length > 0 && total === 0) return "Custom quote";
  const estimatePrefix = customItems.length > 0 ? "Known " : "";
  const fromPrefix = from ? "From " : "";
  return `${estimatePrefix}${formatUsd(total, fromPrefix)}`;
}

function projectSummaryFromBlocks([, annual, corporate, consulting]) {
  const projectBlocks = [annual, corporate, consulting];
  const subtotal = projectBlocks.reduce((sum, block) => sum + block.subtotal, 0);
  const from = projectBlocks.some((block) => block.enabled && block.from);
  const customItems = projectBlocks.flatMap((block) => block.customItems);
  const total = subtotal + vatOf(subtotal);
  return {
    enabled: projectBlocks.some((block) => block.enabled),
    subtotal,
    total,
    from,
    customItems,
  };
}

function renderBlock(block) {
  if (!block.enabled) {
    return `
      <article class="summary-card empty">
        <header><h3>${block.title}</h3><span>${statusLabel(block)}</span></header>
      </article>
    `;
  }

  const lines = block.lines
    .map((item) => {
      const prefix = item.mode === "from" ? "From " : "";
      return `
        <div class="summary-line">
          <span>
            ${item.label}
            ${item.note ? `<small>${item.note}</small>` : ""}
          </span>
          <strong>${formatUsd(item.usd, prefix)}</strong>
        </div>
      `;
    })
    .join("");

  const custom = block.customItems.length
    ? `
      <ul class="custom-list">
        ${block.customItems.map((item) => `<li>${item}</li>`).join("")}
      </ul>
    `
    : "";

  return `
    <article class="summary-card">
      <header><h3>${block.title}</h3><span>${statusLabel(block)}</span></header>
      <div class="summary-body">
        ${lines || ""}
        ${custom}
        ${
          block.subtotal > 0
            ? `
              <div class="summary-totals">
                <div><span>Subtotal before VAT</span><strong>${formatUsd(block.subtotal, block.from ? "From " : "")}</strong></div>
                <div><span>VAT 7%</span><strong>${formatUsd(block.vat, block.from ? "From " : "")}</strong></div>
                <div><span>Total incl. VAT</span><strong>${totalLabel(block)}</strong></div>
              </div>
            `
            : ""
        }
      </div>
    </article>
  `;
}

function renderInsights(monthly, annual) {
  const transactions = sanitizeInt($("#transactions").value, 1, 100000);
  const employees = sanitizeInt($("#employees").value, 0, 10000);
  const monthlyNotes = [];

  if (transactions > 1000) {
    monthlyNotes.push("More than 1,000 monthly business transactions needs manual pricing.");
  } else {
    const band = getMonthlyBand(transactions);
    monthlyNotes.push(`Current band: ${band.label}. Bank fees, tax filings, payroll, and social security are not counted as transactions.`);
  }
  if (checked("#vatReporting")) {
    monthlyNotes.push("VAT filing is added because VAT registered companies usually file PP.30 every month.");
  }
  if (checked("#vendorWht")) {
    monthlyNotes.push("Withholding tax is added for vendor/service payments. PND3 is usually for individuals; PND53 is usually for companies.");
  }
  if (employees > 0) {
    monthlyNotes.push(`Payroll is added automatically because ${employees} worker${employees === 1 ? "" : "s"} were entered.`);
  }

  $("#monthlyInsights").innerHTML = `
    <strong>What this means</strong>
    <ul>${monthlyNotes.map((note) => `<li>${note}</li>`).join("")}</ul>
  `;

  const annualNotes = [];
  if (!checked("#annualEnabled")) {
    annualNotes.push("Turn this on if the company needs annual financial statements, audit, or cleanup of past accounting.");
  } else {
    annualNotes.push("The client sees one annual estimate, while the details show year-end report, audit, and catch-up separately.");
    if (checked("#catchUpNeeded")) {
      annualNotes.push("Catch-up is cleanup/reconstruction before the annual work. It does not replace the audit.");
    }
    if (annual.customItems.length > 0) {
      annualNotes.push("Revenue above the approved audit table needs manual pricing.");
    }
  }

  $("#annualInsights").innerHTML = `
    <strong>What this means</strong>
    <ul>${annualNotes.map((note) => `<li>${note}</li>`).join("")}</ul>
  `;
}

function renderSummary(blocks) {
  const [monthly] = blocks;
  const project = projectSummaryFromBlocks(blocks);

  $("#monthlyGrand").textContent = topAmountLabel(monthly);
  $("#monthlyGrandThb").textContent =
    monthly.enabled && monthly.subtotal > 0
      ? formatThbFromUsd(monthly.total, `${monthly.customItems.length > 0 ? "Known " : ""}${monthly.from ? "From " : ""}`)
      : monthly.enabled
        ? "Manual review required"
        : "THB 0 reference";

  $("#projectGrand").textContent = topAmountLabel(project);
  $("#projectGrandThb").textContent =
    project.total > 0
      ? formatThbFromUsd(project.total, `${project.customItems.length > 0 ? "Known " : ""}${project.from ? "From " : ""}`)
      : project.customItems.length > 0
        ? "Manual review required"
        : "THB 0 reference";

  $("#summaryBlocks").innerHTML = blocks.map(renderBlock).join("");
  renderReview(blocks);
}

function renderReview(blocks) {
  const [monthly] = blocks;
  const project = projectSummaryFromBlocks(blocks);
  const hasStartingPrice = blocks.some((block) => block.enabled && block.from);
  const customItems = [...monthly.customItems, ...project.customItems];

  $("#reviewMonthlyTotal").textContent = topAmountLabel(monthly);
  $("#reviewMonthlyNote").textContent =
    monthly.enabled && monthly.total > 0
      ? formatThbFromUsd(monthly.total, `${monthly.customItems.length > 0 ? "Known " : ""}${monthly.from ? "From " : ""}`)
      : monthly.enabled
        ? "Manual review required"
        : "No monthly service selected";

  $("#reviewProjectTotal").textContent = topAmountLabel(project);
  $("#reviewProjectNote").textContent =
    project.total > 0
      ? formatThbFromUsd(project.total, `${project.customItems.length > 0 ? "Known " : ""}${project.from ? "From " : ""}`)
      : project.customItems.length > 0
        ? "Manual review required"
        : "No annual/project work selected";

  const alert = $("#reviewAlert");
  alert.classList.toggle("warning", hasStartingPrice || customItems.length > 0);
  if (customItems.length > 0) {
    alert.textContent = `Some selected items need manual pricing: ${customItems.join(", ")}. Send the request so the scope can be confirmed.`;
  } else if (hasStartingPrice) {
    alert.textContent = "Some selected items are starting prices. Send the request so the final scope can be confirmed.";
  } else {
    alert.textContent = "Your selected items have fixed estimate pricing. Send the request when you are ready for final confirmation.";
  }
}

function buildTextSummary(blocks) {
  const lines = ["Thai Accounting Calculator Estimate", ""];
  blocks.forEach((block) => {
    lines.push(`${block.title}: ${statusLabel(block)}`);
    if (!block.enabled) {
      lines.push("  Not selected", "");
      return;
    }
    block.lines.forEach((item) => {
      const prefix = item.mode === "from" ? "From " : "";
      lines.push(`  - ${item.label}: ${formatUsd(item.usd, prefix)} before VAT`);
    });
    block.customItems.forEach((item) => lines.push(`  - ${item}: Custom quote required`));
    if (block.subtotal > 0) {
      const prefix = block.from ? "From " : "";
      lines.push(`  Subtotal: ${formatUsd(block.subtotal, prefix)}`);
      lines.push(`  VAT 7%: ${formatUsd(block.vat, prefix)}`);
      lines.push(`  Total incl. VAT: ${formatUsd(block.total, prefix)}`);
    }
    lines.push("");
  });
  return lines.join("\n");
}

function contactValue(selector) {
  return ($(selector)?.value || "").trim();
}

function buildQuoteRequest(blocks) {
  const name = contactValue("#contactName");
  const email = contactValue("#contactEmail");
  const whatsapp = contactValue("#contactWhatsapp");
  const company = contactValue("#contactCompany");
  const note = contactValue("#contactNote");
  const lines = ["Quote Request", ""];

  lines.push("Contact details");
  lines.push(`  Name: ${name || "Not provided"}`);
  lines.push(`  Email: ${email || "Not provided"}`);
  lines.push(`  WhatsApp / phone: ${whatsapp || "Not provided"}`);
  lines.push(`  Company: ${company || "Not provided"}`);
  if (note) lines.push(`  Note: ${note}`);
  lines.push("");
  lines.push(buildTextSummary(blocks));
  lines.push("Important: this is an estimate. Final quote is confirmed after document and scope review.");

  return lines.join("\n");
}

async function copyText(text) {
  await navigator.clipboard.writeText(text);
}

let lastBlocks = [];

function showStep(index, shouldScroll = true) {
  currentStepIndex = Math.max(0, Math.min(STEPS.length - 1, index));

  $$("[data-step-panel]").forEach((panel) => {
    const isActive = Number(panel.dataset.stepPanel) === currentStepIndex;
    panel.classList.toggle("active", isActive);
    panel.setAttribute("aria-hidden", String(!isActive));
  });

  $$("[data-step]").forEach((button) => {
    const stepIndex = Number(button.dataset.step);
    const isActive = stepIndex === currentStepIndex;
    const isComplete = stepIndex < currentStepIndex;
    button.classList.toggle("active", isActive);
    button.classList.toggle("complete", isComplete);
    if (isActive) {
      button.setAttribute("aria-current", "step");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  const step = STEPS[currentStepIndex];
  const nextStep = STEPS[currentStepIndex + 1];
  $("#stepBack").disabled = currentStepIndex === 0;
  $("#stepStatus").textContent = `Step ${currentStepIndex + 1} of ${STEPS.length}`;
  $("#stepHint").textContent = step.title;
  $("#stepNext").querySelector("span").textContent = nextStep ? `Next: ${nextStep.next}` : "Request final quote";
  $("#stepSkip").hidden = currentStepIndex === STEPS.length - 1;

  if (shouldScroll) {
    $(".flow-nav").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (window.lucide) window.lucide.createIcons();
}

function update() {
  $("#transactions").value = sanitizeInt($("#transactions").value, 1, 100000);
  $("#employees").value = sanitizeInt($("#employees").value, 0, 10000);
  $("#fiscalYears").value = sanitizeInt($("#fiscalYears").value, 1, 5);
  $("#backlogYears").value = sanitizeInt($("#backlogYears").value, 1, 5);
  $("#fxRate").value = getFxRate();

  $("#backlogYearsField").hidden = !checked("#catchUpNeeded") || !checked("#annualEnabled");
  renderPriceBadges();
  renderDynamicPriceNotes();

  const monthly = calculateMonthly();
  const annual = calculateAnnual();
  const corporate = calculateCorporate();
  const consulting = calculateConsulting();
  lastBlocks = [monthly, annual, corporate, consulting];

  renderInsights(monthly, annual);
  renderSummary(lastBlocks);

  if (window.lucide) window.lucide.createIcons();
}

function resetCalculator() {
  $("#fxRate").value = 32;
  $("#monthlyEnabled").checked = true;
  $("#transactions").value = 45;
  $("#employees").value = 0;
  $("#vatReporting").checked = false;
  $("#vendorWht").checked = false;
  $("#rushHandling").checked = false;
  $("#annualEnabled").checked = false;
  $("#fiscalYears").value = 1;
  $("#revenueBand").value = "zero";
  $("#catchUpNeeded").checked = false;
  $("#backlogYears").value = 1;
  $("#companyReview").checked = false;
  $("#reviewFinancial").checked = false;
  $("#reviewEnglish").checked = false;
  $("#legalizationRoute").value = "none";
  $("#contactName").value = "";
  $("#contactEmail").value = "";
  $("#contactWhatsapp").value = "";
  $("#contactCompany").value = "";
  $("#contactNote").value = "";
  $("#quoteOutput").value = "";
  $("#quoteOutput").hidden = true;
  $$("[data-corporate], [data-consulting]").forEach((input) => {
    input.checked = false;
  });
  $("#copyStatus").textContent = "";
  $("#quoteStatus").textContent = "";
  showStep(0, false);
  update();
}

function clearCurrentStepSelections() {
  if (currentStepIndex === 0) {
    $("#monthlyEnabled").checked = false;
    $("#vatReporting").checked = false;
    $("#vendorWht").checked = false;
    $("#employees").value = 0;
    $("#rushHandling").checked = false;
  }

  if (currentStepIndex === 1) {
    $("#annualEnabled").checked = false;
    $("#catchUpNeeded").checked = false;
    $("#backlogYears").value = 1;
  }

  if (currentStepIndex === 2) {
    $("#companyReview").checked = false;
    $("#reviewFinancial").checked = false;
    $("#reviewEnglish").checked = false;
    $("#legalizationRoute").value = "none";
    $$("[data-corporate]").forEach((input) => {
      input.checked = false;
    });
    $$("[data-consulting]").forEach((input) => {
      input.checked = false;
    });
  }

  update();
}

function bindEvents() {
  $$("input, select").forEach((element) => {
    element.addEventListener("input", update);
    element.addEventListener("change", update);
  });

  $$("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      showStep(Number(button.dataset.step));
    });
  });

  $("#stepBack").addEventListener("click", () => {
    showStep(currentStepIndex - 1);
  });

  $("#stepSkip").addEventListener("click", () => {
    clearCurrentStepSelections();
    showStep(currentStepIndex + 1);
  });

  $("#stepNext").addEventListener("click", () => {
    if (currentStepIndex < STEPS.length - 1) {
      showStep(currentStepIndex + 1);
      return;
    }
    $(".estimate-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#contactName").focus({ preventScroll: true });
  });

  $("#reviewQuoteButton").addEventListener("click", () => {
    $(".estimate-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    $("#contactName").focus({ preventScroll: true });
  });

  $("#reviewDetailsButton").addEventListener("click", () => {
    const details = $(".estimate-details");
    details.open = true;
    details.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("#resetButton").addEventListener("click", resetCalculator);

  $("#copySummary").addEventListener("click", async () => {
    const text = buildTextSummary(lastBlocks);
    try {
      await copyText(text);
      $("#copyStatus").textContent = "Estimate copied.";
    } catch {
      $("#copyStatus").textContent = "Copy blocked by browser. Select the summary text manually.";
    }
  });

  $("#quoteForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = contactValue("#contactName");
    const email = contactValue("#contactEmail");
    const whatsapp = contactValue("#contactWhatsapp");

    if (!name || (!email && !whatsapp)) {
      $("#quoteStatus").textContent = "Add your name and at least email or WhatsApp.";
      $("#quoteOutput").hidden = true;
      return;
    }

    const requestText = buildQuoteRequest(lastBlocks);
    $("#quoteOutput").value = requestText;
    $("#quoteOutput").hidden = false;

    try {
      await copyText(requestText);
      $("#quoteStatus").textContent = "Quote request prepared and copied. The text is also shown below.";
    } catch {
      $("#quoteStatus").textContent = "Quote request prepared below. Browser copy was blocked.";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  showStep(0, false);
  update();
  if (window.lucide) window.lucide.createIcons();
});

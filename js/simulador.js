/**
 * simulador.js — Lógica completa do Simulador de Orçamento Solar
 *
 * Responsabilidades:
 *  - Navegação entre os 3 passos do formulário com animações
 *  - Sincronização bidirecional entre slider e input numérico
 *  - Validação e sanitização de todos os campos
 *  - Cálculos de dimensionamento do sistema fotovoltaico
 *  - Renderização dos resultados com animação de entrada
 *  - Gráfico de barras (economia acumulada) via Canvas API
 *  - Gráfico de rosca (impacto de CO₂) via Canvas API
 */

'use strict';

/* ==========================================================================
   CONSTANTS — market reference values used in all calculations
   ========================================================================== */

const TARIFF_KWH      = 0.75;   // R$/kWh — tarifa média CEMIG (Sul de Minas)
const KWP_DIVISOR     = 148;    // kWh/mês por kWp instalado (irradiação Sul de Minas)
const PANEL_WATT      = 600;    // potência em watts de cada painel (padrão atual)
const COST_PER_KWP    = 3222;   // custo médio de instalação por kWp (R$)
const SAVINGS_RATE    = 0.95;   // redução esperada na conta: 95%
const CO2_KG_PER_KWH  = 0.084;  // kg de CO₂ evitado por kWh gerado
const AVG_DOMESTIC_CO2 = 1500;  // kg CO₂/ano — emissão doméstica média
const CHART_YEARS     = 25;     // horizonte do gráfico de barras (anos)
const MIN_BILL        = 100;    // valor mínimo da conta de luz (R$)
const MAX_BILL        = 20000;  // valor máximo aceito pelo input manual (R$)
const SLIDER_MAX      = 2000;   // valor máximo do slider (R$)

/* ==========================================================================
   STATE — form selections and current bill value
   ========================================================================== */

let currentStep           = 1;
let selectedPropertyType  = null;
let selectedRoofType      = null;
let billValue             = 350;

/* ==========================================================================
   ENTRY POINT — initialize everything after the DOM is ready
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initStepNavigation();
  initSlider();
  initCalculateButton();
  initRecalcButton();
});

/* ==========================================================================
   STEP NAVIGATION
   ========================================================================== */

/**
 * Binds all click and change events that drive the multi-step form.
 */
function initStepNavigation() {
  // Step 1 — property type radio buttons
  document.querySelectorAll('input[name="propertyType"]').forEach(radio => {
    radio.addEventListener('change', () => {
      selectedPropertyType = sanitizeText(radio.value);
      document.getElementById('step1Next').disabled = false;
      highlightSelectedCard('propertyType');
    });
  });

  // Step 2 — roof type radio buttons
  document.querySelectorAll('input[name="roofType"]').forEach(radio => {
    radio.addEventListener('change', () => {
      selectedRoofType = sanitizeText(radio.value);
      document.getElementById('step2Next').disabled = false;
      highlightSelectedCard('roofType');
    });
  });

  // Navigation buttons
  document.getElementById('step1Next').addEventListener('click', () => {
    if (selectedPropertyType) goToStep(2);
  });

  document.getElementById('step2Back').addEventListener('click', () => goToStep(1));

  document.getElementById('step2Next').addEventListener('click', () => {
    if (selectedRoofType) goToStep(3);
  });

  document.getElementById('step3Back').addEventListener('click', () => goToStep(2));
}

/**
 * Transitions the form to a new step with a fade-in animation.
 * @param {number} stepNumber - Target step (1, 2, or 3)
 */
function goToStep(stepNumber) {
  const fromEl = document.getElementById(`step${currentStep}`);
  const toEl   = document.getElementById(`step${stepNumber}`);

  // Hide current step
  fromEl.classList.add('sim-step--hidden');
  fromEl.classList.remove('sim-step--enter');

  // Show next step and trigger entry animation
  toEl.classList.remove('sim-step--hidden');
  toEl.classList.add('sim-step--enter');

  // Clean up animation class once it finishes
  toEl.addEventListener('animationend', () => {
    toEl.classList.remove('sim-step--enter');
  }, { once: true });

  currentStep = stepNumber;
  updateProgressBar(stepNumber);
}

/**
 * Updates the progress bar fill width and step indicator states.
 * @param {number} step - Current active step number
 */
function updateProgressBar(step) {
  const fill = document.getElementById('progressFill');
  // Each step represents 1/3 of the total width
  fill.style.width = `${(step / 3) * 100}%`;

  // Update ARIA attribute for screen readers
  const progressEl = document.querySelector('.sim-progress');
  if (progressEl) {
    progressEl.setAttribute('aria-valuenow', step);
    progressEl.setAttribute('aria-label', `Progresso do simulador: passo ${step} de 3`);
  }

  // Toggle .active and .completed classes on each step indicator
  document.querySelectorAll('.sim-progress__step').forEach((el, idx) => {
    const stepNum = idx + 1;
    el.classList.toggle('active',    stepNum === step);
    el.classList.toggle('completed', stepNum < step);
  });
}

/**
 * Adds the .selected class to the card matching the checked radio,
 * removes it from all others in the same group.
 * @param {string} groupName - The radio input group name attribute
 */
function highlightSelectedCard(groupName) {
  document.querySelectorAll(`input[name="${groupName}"]`).forEach(radio => {
    const card = radio.closest('.sim-option-card');
    if (card) card.classList.toggle('selected', radio.checked);
  });
}

/* ==========================================================================
   SLIDER AND NUMBER INPUT SYNC (Step 3)
   ========================================================================== */

/**
 * Initializes bidirectional sync between the range slider and number input.
 * The slider covers R$100–R$2000; the input allows up to R$20000.
 */
function initSlider() {
  const slider  = document.getElementById('billSlider');
  const input   = document.getElementById('billInput');
  const display = document.getElementById('billDisplay');

  // Set initial slider fill on load
  updateSliderFill(slider);

  // Slider moves → update input, display, and state
  slider.addEventListener('input', () => {
    const value = parseInt(slider.value, 10);
    billValue = value;
    input.value = value;
    display.textContent = formatNumber(value);
    slider.setAttribute('aria-valuenow', value);
    updateSliderFill(slider);
  });

  // Number input changes → update display, state, and slider if in range
  input.addEventListener('input', () => {
    // Strip any non-numeric characters for security
    const rawValue  = input.value.replace(/[^0-9]/g, '');
    const parsed    = parseInt(rawValue, 10);
    const value     = isNaN(parsed) ? MIN_BILL : clamp(parsed, MIN_BILL, MAX_BILL);

    billValue = value;
    display.textContent = formatNumber(value);

    // Sync slider only when value is within its own range
    const sliderValue = Math.min(value, SLIDER_MAX);
    slider.value = sliderValue;
    slider.setAttribute('aria-valuenow', sliderValue);
    updateSliderFill(slider);
  });

  // Sanitize and clamp on blur to prevent out-of-range values
  input.addEventListener('blur', () => {
    let value = parseInt(input.value, 10);
    if (isNaN(value) || value < MIN_BILL) value = MIN_BILL;
    if (value > MAX_BILL) value = MAX_BILL;
    billValue  = value;
    input.value = value;
    display.textContent = formatNumber(value);
  });
}

/**
 * Updates the CSS custom property that drives the slider's fill gradient.
 * @param {HTMLInputElement} slider - The range input element
 */
function updateSliderFill(slider) {
  const min = parseInt(slider.min, 10);
  const max = parseInt(slider.max, 10);
  const val = parseInt(slider.value, 10);
  const pct = ((val - min) / (max - min)) * 100;
  slider.style.setProperty('--fill-pct', `${pct}%`);
}

/* ==========================================================================
   CALCULATE BUTTON
   ========================================================================== */

/**
 * Binds the "Calcular agora" button; runs calculations and shows results.
 */
function initCalculateButton() {
  document.getElementById('calcBtn').addEventListener('click', () => {
    if (!selectedPropertyType || !selectedRoofType) return;

    // Final sanitization of the bill value before calculation
    const input = document.getElementById('billInput');
    let bill    = parseInt(input.value, 10);
    if (isNaN(bill) || bill < MIN_BILL) bill = MIN_BILL;
    if (bill > MAX_BILL) bill = MAX_BILL;
    billValue = bill;

    const results = calculateResults(billValue);
    showResults(results);
  });
}

/* ==========================================================================
   CALCULATIONS
   ========================================================================== */

/**
 * Calculates all solar system estimates from a monthly electricity bill value.
 * All formulas use the market reference constants defined at the top of this file.
 *
 * @param {number} bill - Monthly electricity bill in R$
 * @returns {Object} All calculated metrics
 */
function calculateResults(bill) {
  // kWh consumidos por mês = conta ÷ tarifa
  const monthlyConsumption = bill / TARIFF_KWH;

  // Tamanho do sistema em kWp = consumo mensal ÷ 120
  const systemKwp = monthlyConsumption / KWP_DIVISOR;

  // Número de painéis de 400W (arredondado para cima)
  const numPanels = Math.ceil((systemKwp * 1000) / PANEL_WATT);

  // Custo estimado do sistema = kWp × R$4.500
  const systemCost = systemKwp * COST_PER_KWP;

  // Economia mensal = 95% da conta de luz
  const monthlySavings = bill * SAVINGS_RATE;

  // Economia anual
  const annualSavings = monthlySavings * 12;

  // Payback em anos = custo ÷ economia anual
  const paybackYears = systemCost / annualSavings;

  // CO₂ evitado por ano em kg = consumo mensal × 12 × 0,084
  const co2PerYear = monthlyConsumption * 12 * CO2_KG_PER_KWH;

  return {
    bill,
    monthlyConsumption: Math.round(monthlyConsumption),
    systemKwp:          parseFloat(systemKwp.toFixed(2)),
    numPanels,
    systemCost:         Math.round(systemCost),
    monthlySavings:     Math.round(monthlySavings),
    annualSavings:      Math.round(annualSavings),
    paybackYears:       parseFloat(paybackYears.toFixed(1)),
    co2PerYear:         Math.round(co2PerYear),
  };
}

/* ==========================================================================
   RESULTS DISPLAY
   ========================================================================== */

/**
 * Hides the form area and reveals the results section, populating all values
 * and triggering card animations and chart rendering.
 *
 * @param {Object} results - The object returned by calculateResults()
 */
function showResults(results) {
  const formArea    = document.getElementById('simFormArea');
  const resultsArea = document.getElementById('simResultsArea');

  // Populate summary tags with the user's selections
  const tagLabels = {
    residencial:  'Residencial',
    comercial:    'Comercial',
    rural:        'Rural',
    ceramica:     'Cerâmica',
    metalica:     'Metálica',
    fibrocimento: 'Fibrocimento',
    laje:         'Laje',
  };

  const tagsEl = document.getElementById('resultTags');
  tagsEl.innerHTML = '';
  [selectedPropertyType, selectedRoofType, `R$ ${formatNumber(results.bill)}/mês`].forEach(label => {
    const span = document.createElement('span');
    span.className = 'sim-tag';
    // tagLabels lookup or the raw label (already safe, comes from our own constants)
    span.textContent = tagLabels[label] || label;
    tagsEl.appendChild(span);
  });

  // Populate metric card values
  document.getElementById('result-size').textContent    = results.systemKwp;
  document.getElementById('result-panels').textContent  = results.numPanels;
  document.getElementById('result-savings').textContent = `R$ ${formatNumber(results.monthlySavings)}`;
  document.getElementById('result-payback').textContent = results.paybackYears;
  document.getElementById('result-cost').textContent    = `R$ ${formatNumber(results.systemCost)}`;

  // Hide form, show results
  formArea.classList.add('sim-form-area--hidden');
  resultsArea.removeAttribute('hidden');

  // Trigger transition on next paint to ensure CSS transition fires
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      resultsArea.classList.add('sim-results--visible');
    });
  });

  // Staggered card reveal animations
  const cards = resultsArea.querySelectorAll('.sim-card');
  cards.forEach((card, idx) => {
    setTimeout(() => card.classList.add('revealed'), 200 + idx * 130);
  });

  // Scroll to results area smoothly
  setTimeout(() => {
    resultsArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 150);

  // Draw charts after cards have animated in
  setTimeout(() => {
    drawSavingsChart(results);
    drawCo2Chart(results);
  }, 700);
}

/* ==========================================================================
   RECALCULATE BUTTON
   ========================================================================== */

/**
 * Binds the "Simular novamente" button to reset the UI back to step 1.
 */
function initRecalcButton() {
  document.getElementById('recalcBtn').addEventListener('click', () => {
    const formArea    = document.getElementById('simFormArea');
    const resultsArea = document.getElementById('simResultsArea');

    // Hide results
    resultsArea.classList.remove('sim-results--visible');
    resultsArea.setAttribute('hidden', '');

    // Show form
    formArea.classList.remove('sim-form-area--hidden');

    // Reset all steps and show step 1
    document.querySelectorAll('.sim-step').forEach(el => el.classList.add('sim-step--hidden'));
    document.getElementById('step1').classList.remove('sim-step--hidden');
    currentStep = 1;
    updateProgressBar(1);

    // Reset card opacity for next reveal
    document.querySelectorAll('.sim-card').forEach(card => card.classList.remove('revealed'));

    // Scroll back to the form
    formArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/* ==========================================================================
   CANVAS CHART 1 — Bar chart: cumulative savings over 25 years
   ========================================================================== */

/**
 * Draws a bar chart on the #savingsChart canvas showing cumulative savings
 * for each year from 1 to 25, with a dashed vertical payback line.
 *
 * @param {Object} results - Calculation results object
 */
function drawSavingsChart(results) {
  const canvas = document.getElementById('savingsChart');
  if (!canvas) return;

  const dpr    = window.devicePixelRatio || 1;
  const parent = canvas.parentElement;

  const cssW = parent.offsetWidth;
  const cssH = Math.min(Math.round(cssW * 0.52), 300);

  // Set physical and logical dimensions for crisp rendering
  canvas.width  = cssW * dpr;
  canvas.height = cssH * dpr;
  canvas.style.width  = `${cssW}px`;
  canvas.style.height = `${cssH}px`;

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // Layout margins
  const ML = 64;  // left   — space for Y axis labels
  const MR = 16;  // right
  const MT = 28;  // top
  const MB = 44;  // bottom — space for X axis labels

  const chartW = cssW - ML - MR;
  const chartH = cssH - MT - MB;

  // Build cumulative savings data: savings × years
  const data = [];
  for (let y = 1; y <= CHART_YEARS; y++) {
    data.push(results.annualSavings * y);
  }
  const maxVal = data[CHART_YEARS - 1];

  // Design tokens (matching CSS variables)
  const COLOR_PRIMARY   = '#3DBE5A';
  const COLOR_PRE_PAY   = 'rgba(61,190,90,0.4)';
  const COLOR_ACCENT    = '#F07020';
  const COLOR_MUTED     = '#5a6b60';
  const COLOR_BORDER    = '#d5ddd7';
  const FONT_BODY       = '11px Inter, sans-serif';
  const FONT_BOLD       = 'bold 11px Inter, sans-serif';

  const barW    = chartW / CHART_YEARS;
  const barGap  = barW * 0.22;
  const barFill = barW - barGap;

  const paybackYear = Math.ceil(results.paybackYears);

  // Draw horizontal gridlines and Y axis labels
  const yTickCount = 5;
  for (let i = 0; i <= yTickCount; i++) {
    const val = (maxVal / yTickCount) * i;
    const y   = MT + chartH - (val / maxVal) * chartH;

    ctx.beginPath();
    ctx.strokeStyle = i === 0 ? COLOR_BORDER : 'rgba(213,221,215,0.6)';
    ctx.lineWidth   = 1;
    ctx.moveTo(ML, y);
    ctx.lineTo(cssW - MR, y);
    ctx.stroke();

    // Y label: compact format (R$20k etc.)
    ctx.fillStyle    = COLOR_MUTED;
    ctx.font         = FONT_BODY;
    ctx.textAlign    = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatCompact(val), ML - 6, y);
  }

  // Draw each bar
  for (let i = 0; i < CHART_YEARS; i++) {
    const x         = ML + i * barW + barGap / 2;
    const barHeight = (data[i] / maxVal) * chartH;
    const y         = MT + chartH - barHeight;

    // Bars before payback are lighter; post-payback are full green
    ctx.fillStyle = (i + 1) <= paybackYear ? COLOR_PRE_PAY : COLOR_PRIMARY;

    drawBarWithRoundedTop(ctx, x, y, barFill, barHeight, 3);
    ctx.fill();

    // X axis labels: year 1, then every 5 years
    if (i === 0 || (i + 1) % 5 === 0) {
      ctx.fillStyle    = COLOR_MUTED;
      ctx.font         = FONT_BODY;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`Ano ${i + 1}`, x + barFill / 2, MT + chartH + 6);
    }
  }

  // Draw dashed vertical payback line
  if (paybackYear >= 1 && paybackYear <= CHART_YEARS) {
    const lineX = ML + (paybackYear - 1) * barW + barW / 2;

    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = COLOR_ACCENT;
    ctx.lineWidth   = 2;
    ctx.setLineDash([5, 4]);
    ctx.moveTo(lineX, MT);
    ctx.lineTo(lineX, MT + chartH);
    ctx.stroke();
    ctx.restore();

    // Payback label — position it to the right of the line, or left if near the edge
    const labelX  = lineX + chartW * 0.05 > cssW - MR - 100 ? lineX - 8 : lineX + 8;
    const labelAl = lineX + chartW * 0.05 > cssW - MR - 100 ? 'right' : 'left';

    ctx.fillStyle    = COLOR_ACCENT;
    ctx.font         = FONT_BOLD;
    ctx.textAlign    = labelAl;
    ctx.textBaseline = 'top';
    ctx.fillText(`Payback: ${results.paybackYears} anos`, labelX, MT + 4);
  }

  // Draw axes
  ctx.beginPath();
  ctx.strokeStyle = COLOR_BORDER;
  ctx.lineWidth   = 1.5;
  ctx.moveTo(ML, MT);
  ctx.lineTo(ML, MT + chartH);
  ctx.lineTo(cssW - MR, MT + chartH);
  ctx.stroke();
}

/**
 * Draws a rectangle with rounded top corners.
 * Used to give bars a polished look without requiring ctx.roundRect().
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x  - Left edge
 * @param {number} y  - Top edge
 * @param {number} w  - Width
 * @param {number} h  - Height
 * @param {number} r  - Corner radius for the top two corners
 */
function drawBarWithRoundedTop(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/* ==========================================================================
   CANVAS CHART 2 — Doughnut chart: CO₂ environmental impact
   ========================================================================== */

/**
 * Draws a doughnut chart comparing CO₂ avoided per year against the
 * average domestic emissions of 1500 kg/year.
 *
 * @param {Object} results - Calculation results object
 */
function drawCo2Chart(results) {
  const canvas = document.getElementById('co2Chart');
  if (!canvas) return;

  const dpr    = window.devicePixelRatio || 1;
  const parent = canvas.parentElement;

  // Square canvas: use the smaller of the container width or 240px
  const size = Math.min(parent.offsetWidth, 240);

  canvas.width  = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width  = `${size}px`;
  canvas.style.height = `${size}px`;

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const cx      = size / 2;
  const cy      = size / 2;
  const outerR  = size * 0.43;
  const innerR  = size * 0.27;

  const co2Avoided = results.co2PerYear;
  const total      = co2Avoided + AVG_DOMESTIC_CO2;

  // Angles: each segment is proportional to its value
  const avoidedAngle = (co2Avoided / total) * Math.PI * 2;
  const avgAngle     = (AVG_DOMESTIC_CO2 / total) * Math.PI * 2;
  const GAP          = 0.05; // radians of gap between segments
  const START        = -Math.PI / 2; // start at the 12 o'clock position

  // Segment 1: CO₂ avoided (green)
  drawDoughnutSegment(
    ctx, cx, cy, outerR, innerR,
    START + GAP / 2,
    START + avoidedAngle - GAP / 2,
    '#3DBE5A'
  );

  // Segment 2: Average domestic CO₂ (light gray)
  drawDoughnutSegment(
    ctx, cx, cy, outerR, innerR,
    START + avoidedAngle + GAP / 2,
    START + Math.PI * 2 - GAP / 2,
    '#d5ddd7'
  );

  // Center text: percentage of total that is avoided
  const pct = Math.round((co2Avoided / total) * 100);
  ctx.fillStyle    = '#1E2A22';
  ctx.font         = `bold ${Math.round(size * 0.11)}px Barlow, sans-serif`;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${pct}%`, cx, cy - size * 0.055);

  ctx.fillStyle = '#5a6b60';
  ctx.font      = `${Math.round(size * 0.065)}px Inter, sans-serif`;
  ctx.fillText('do total', cx, cy + size * 0.065);

  // Update HTML legend below the chart
  const legendEl = document.getElementById('co2Legend');
  if (legendEl) {
    legendEl.innerHTML = '';

    const items = [
      { color: '#3DBE5A', label: `CO₂ evitado: `, bold: `${formatNumber(co2Avoided)} kg/ano` },
      { color: '#d5ddd7', label: `Emissão média doméstica: `, bold: `1.500 kg/ano` },
    ];

    items.forEach(item => {
      const div  = document.createElement('div');
      div.className = 'sim-legend-item';

      const dot = document.createElement('span');
      dot.className = 'sim-legend-dot';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.backgroundColor = item.color;

      const text = document.createElement('span');
      text.textContent = item.label;

      const strong = document.createElement('strong');
      strong.textContent = item.bold;

      text.appendChild(strong);
      div.appendChild(dot);
      div.appendChild(text);
      legendEl.appendChild(div);
    });
  }
}

/**
 * Draws a single segment of a doughnut chart using two arcs.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx - Center X
 * @param {number} cy - Center Y
 * @param {number} outerR - Outer radius
 * @param {number} innerR - Inner radius (hole)
 * @param {number} startAngle - Start angle in radians
 * @param {number} endAngle   - End angle in radians
 * @param {string} color      - Fill color
 */
function drawDoughnutSegment(ctx, cx, cy, outerR, innerR, startAngle, endAngle, color) {
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, startAngle, endAngle);            // outer arc (clockwise)
  ctx.arc(cx, cy, innerR, endAngle, startAngle, true);      // inner arc (counter-clockwise — creates the hole)
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/* ==========================================================================
   UTILITY FUNCTIONS
   ========================================================================== */

/**
 * Formats a number using Brazilian locale (thousand separators).
 * @param {number} n
 * @returns {string}
 */
function formatNumber(n) {
  return Math.round(n).toLocaleString('pt-BR');
}

/**
 * Formats large numbers compactly for chart axis labels.
 * @param {number} n
 * @returns {string}
 */
function formatCompact(n) {
  if (n >= 1000000) return `R$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000)    return `R$${(n / 1000).toFixed(0)}k`;
  return `R$${Math.round(n)}`;
}

/**
 * Clamps a value between min and max (inclusive).
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Strips characters that are not letters, numbers, or hyphens from a string.
 * Used to sanitize radio button values that come from our own HTML.
 * @param {string} text
 * @returns {string}
 */
function sanitizeText(text) {
  return String(text).replace(/[^a-zA-Z0-9\-áéíóúàâêôãõçÁÉÍÓÚÀÂÊÔÃÕÇ]/g, '').slice(0, 50);
}

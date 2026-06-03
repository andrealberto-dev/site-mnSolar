/**
 * comoFunciona.js — Interactivity for the "Como Funciona" page
 *
 * Handles: interactive flow diagram (step selection + detail panel),
 * animated ROI bars on scroll, FAQ accordion, and navbar scroll effects.
 */

/* ==========================================================================
   FLOW DIAGRAM — interactive step selection
   ========================================================================== */

/**
 * Data for each step in the photovoltaic system flow.
 * Each object defines the step's icon, title, description, and key facts.
 */
const FLOW_STEPS_DATA = [
  {
    id: 'sol',
    title: 'O Sol',
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    description: 'A energia solar fotovoltaica tem origem na radiação emitida pelo sol. Os raios solares chegam à Terra com uma irradiância média de cerca de 1.000 W/m² em condições ideais. O Brasil, especialmente a região do Sul de Minas Gerais, possui um dos maiores índices de irradiação solar do mundo — ideal para a geração de energia fotovoltaica ao longo de todo o ano.',
    facts: [
      { label: 'Irradiância média', value: '~1.000 W/m² (condição padrão)' },
      { label: 'Horas de sol em Minas', value: '5 a 6 horas por dia (média anual)' },
      { label: 'Fonte', value: 'Renovável e inesgotável' },
    ],
  },
  {
    id: 'paineis',
    title: 'Painéis Solares',
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="12" y1="3" x2="12" y2="17"/></svg>`,
    description: 'Os painéis fotovoltaicos são compostos por células de silício que convertem a luz solar diretamente em corrente elétrica contínua (CC) por meio do efeito fotovoltaico. Cada painel é formado por várias células agrupadas em série e paralelo para atingir a tensão e corrente desejadas. Os painéis são projetados para suportar chuva, granizo e variações de temperatura, com vida útil média superior a 25 anos.',
    facts: [
      { label: 'Eficiência típica', value: '18% a 22% (monocristalinos)' },
      { label: 'Vida útil', value: '25 a 30 anos com garantia de performance' },
      { label: 'Corrente gerada', value: 'Corrente Contínua (CC)' },
    ],
  },
  {
    id: 'inversor',
    title: 'Inversor',
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><path d="M6 11h4"/><path d="M14 11h4"/></svg>`,
    description: 'O inversor é o coração do sistema fotovoltaico. Ele converte a corrente contínua (CC) gerada pelos painéis em corrente alternada (CA) — o tipo de eletricidade usada pelos equipamentos domésticos e pela rede elétrica. Os inversores modernos possuem monitoramento em tempo real via aplicativo, possibilitando acompanhar a geração hora a hora, identificar falhas e otimizar o desempenho do sistema.',
    facts: [
      { label: 'Conversão', value: 'Corrente Contínua → Corrente Alternada' },
      { label: 'Eficiência', value: '97% a 99%' },
      { label: 'Monitoramento', value: 'Via aplicativo em tempo real' },
    ],
  },
  {
    id: 'quadro',
    title: 'Quadro Elétrico',
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2"/><path d="M9 2v20"/><path d="M13 9h5"/><path d="M13 12h5"/><path d="M13 15h5"/></svg>`,
    description: 'A energia em corrente alternada sai do inversor e entra no quadro de distribuição elétrica da residência ou empresa. A partir daí, ela é distribuída para todos os pontos de consumo do imóvel. O sistema fotovoltaico é conectado ao quadro de forma que a energia solar seja prioritariamente consumida pelos aparelhos elétricos, e apenas o excedente seja injetado na rede da distribuidora.',
    facts: [
      { label: 'Prioridade', value: 'Consumo próprio antes da rede' },
      { label: 'Proteção', value: 'Disjuntores e dispositivos de segurança' },
      { label: 'Norma', value: 'NBR 5410 e ANEEL RN 482/2012' },
    ],
  },
  {
    id: 'consumo',
    title: 'Sua Casa / Empresa',
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    description: 'Toda a energia gerada pelo sistema fotovoltaico alimenta diretamente os equipamentos e aparelhos do imóvel — ar-condicionado, iluminação, eletrodomésticos, computadores, etc. Quanto mais você consumir durante o dia (quando os painéis estão gerando), maior será a sua economia. O consumo noturno ou em dias nublados é abastecido pela rede da distribuidora, descontando os créditos acumulados.',
    facts: [
      { label: 'Aproveitamento ideal', value: 'Consumo diurno (horário de geração)' },
      { label: 'Economia média', value: '80% a 95% na conta de luz' },
      { label: 'Equipamentos atendidos', value: 'Todos os 127V/220V convencionais' },
    ],
  },
  {
    id: 'rede',
    title: 'Rede Elétrica',
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><line x1="12" y1="8" x2="5.5" y2="16.5"/><line x1="12" y1="8" x2="18.5" y2="16.5"/></svg>`,
    description: 'Quando o sistema gera mais energia do que o imóvel consome (comum nos finais de semana e durante o dia com baixo consumo), o excedente é injetado na rede da distribuidora. Por lei (ANEEL Resolução Normativa 482/2012 e Lei 14.300/2022), a distribuidora é obrigada a registrar esses créditos em kWh, que são descontados nas contas futuras. O sistema funciona como uma "bateria virtual" na rede elétrica.',
    facts: [
      { label: 'Base legal', value: 'ANEEL RN 482 e Lei 14.300/2022' },
      { label: 'Créditos', value: 'Compensados nas contas seguintes' },
      { label: 'Validade dos créditos', value: '60 meses após a geração' },
    ],
  },
];

/**
 * Renders the detail panel for the selected flow step.
 *
 * @param {Object} stepData — Data object for the selected step
 */
const renderFlowDetail = (stepData) => {
  const panel = document.getElementById('flowDetail');
  if (!panel) return;

  // Build facts HTML safely using textContent to avoid XSS
  const factsHTML = stepData.facts.map(fact => `
    <div class="flow-detail__fact">
      <span class="flow-detail__fact-label">${escapeHtml(fact.label)}</span>
      <span class="flow-detail__fact-value">${escapeHtml(fact.value)}</span>
    </div>
  `).join('');

  panel.innerHTML = `
    <div class="flow-detail__header">
      <div class="flow-detail__icon">${stepData.icon}</div>
      <h3 class="flow-detail__title">${escapeHtml(stepData.title)}</h3>
    </div>
    <p class="flow-detail__body">${escapeHtml(stepData.description)}</p>
    <div class="flow-detail__facts">${factsHTML}</div>
  `;

  panel.classList.add('visible');
};

/**
 * Escapes HTML special characters to prevent XSS.
 *
 * @param {string} str — Raw string
 * @returns {string} — HTML-escaped string
 */
const escapeHtml = (str) => {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * Initializes the interactive flow diagram by attaching click and keyboard
 * handlers to each step node.
 */
const initFlowDiagram = () => {
  const steps = document.querySelectorAll('.flow-step');
  if (!steps.length) return;

  const activateStep = (stepEl) => {
    steps.forEach(s => s.classList.remove('active'));
    stepEl.classList.add('active');

    const stepId = stepEl.dataset.step;
    const data = FLOW_STEPS_DATA.find(d => d.id === stepId);
    if (data) renderFlowDetail(data);

    // Scroll detail panel into view on mobile
    const panel = document.getElementById('flowDetail');
    if (panel && window.innerWidth < 900) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  steps.forEach(step => {
    step.addEventListener('click', () => activateStep(step));

    // Keyboard accessibility: Enter / Space activates the step
    step.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateStep(step);
      }
    });
  });

  // Activate first step by default
  if (steps[0]) activateStep(steps[0]);
};

/* ==========================================================================
   ROI BARS — animate fill on scroll
   ========================================================================== */

/**
 * Animates the ROI progress bars when the ROI panel enters the viewport.
 * Uses IntersectionObserver for performance-safe triggering.
 */
const initRoiBars = () => {
  const roiPanel = document.querySelector('.roi-panel');
  if (!roiPanel) return;

  const bars = roiPanel.querySelectorAll('.roi-bar-fill[data-width]');
  let animated = false;

  const animateBars = () => {
    if (animated) return;
    animated = true;
    bars.forEach(bar => {
      const target = bar.dataset.width;
      // Small delay using CSS transition defined in comoFunciona.css
      setTimeout(() => {
        bar.style.width = target;
      }, 100);
    });
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateBars();
        observer.unobserve(roiPanel);
      }
    });
  }, { threshold: 0.3 });

  observer.observe(roiPanel);
};

/* ==========================================================================
   FAQ ACCORDION
   ========================================================================== */

/**
 * Initializes the FAQ accordion. Clicking a question toggles its answer
 * open/closed; only one can be open at a time.
 */
const initFaqAccordion = () => {
  const faqItems = document.querySelectorAll('.faq-item');
  if (!faqItems.length) return;

  faqItems.forEach(item => {
    const question = item.querySelector('.faq-item__question');
    if (!question) return;

    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      // Close all items
      faqItems.forEach(i => {
        i.classList.remove('open');
        i.querySelector('.faq-item__question')?.setAttribute('aria-expanded', 'false');
      });

      // Toggle clicked item
      if (!isOpen) {
        item.classList.add('open');
        question.setAttribute('aria-expanded', 'true');
      }
    });

    question.setAttribute('aria-expanded', 'false');
    question.setAttribute('role', 'button');
    question.setAttribute('tabindex', '0');

    // Keyboard accessibility
    question.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        question.click();
      }
    });
  });
};

/* ==========================================================================
   NAVBAR — same scroll effect as main.js (shared behavior)
   ========================================================================== */

/**
 * Adds scroll-based shadow to the navbar on this page.
 */
const initNavbarScroll = () => {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
};

/**
 * Toggles the mobile navigation menu open/closed.
 */
const initMobileMenu = () => {
  const hamburger = document.querySelector('.navbar__hamburger');
  const mobileMenu = document.querySelector('.navbar__mobile-menu');
  if (!hamburger || !mobileMenu) return;

  hamburger.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('open');
    hamburger.classList.toggle('active', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
  });
};

/* ==========================================================================
   INIT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initNavbarScroll();
  initMobileMenu();
  initFlowDiagram();
  initRoiBars();
  initFaqAccordion();
});

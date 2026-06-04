/**
 * main.js — Core interactivity for the MN Solar homepage (index.html)
 *
 * Handles: navbar scroll behavior, mobile menu toggle, contact form
 * validation and submission, smooth scrolling, and active link tracking.
 */

/* ==========================================================================
   NAVBAR — scroll shadow + mobile menu toggle
   ========================================================================== */

/**
 * Adds "scrolled" class to navbar when page is scrolled past threshold,
 * enabling the drop shadow defined in components.css.
 */
const initNavbarScroll = () => {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // run on load in case page is pre-scrolled
};

/**
 * Toggles the mobile navigation menu open/closed.
 */
const initMobileMenu = () => {
  const hamburger = document.querySelector('.navbar__hamburger');
  const mobileMenu = document.querySelector('.navbar__mobile-menu');
  if (!hamburger || !mobileMenu) return;

  const toggle = () => {
    const isOpen = mobileMenu.classList.toggle('open');
    hamburger.classList.toggle('active', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
  };

  hamburger.addEventListener('click', toggle);

  // Close menu when a mobile link is clicked
  mobileMenu.querySelectorAll('.navbar__mobile-link').forEach(link => {
    link.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      hamburger.classList.remove('active');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });
};

/* ==========================================================================
   CONTACT FORM — validation & submission
   ========================================================================== */

/**
 * Sanitizes a string by removing HTML tags and trimming whitespace.
 * Prevents XSS when displaying user data.
 *
 * @param {string} str — Raw input value
 * @returns {string} — Sanitized string
 */
const sanitizeInput = (str) => {
  const div = document.createElement('div');
  div.textContent = String(str).trim();
  return div.textContent;
};

/**
 * Validates a Brazilian phone number (accepts formats with DDD).
 *
 * @param {string} phone — Phone string to test
 * @returns {boolean}
 */
const isValidPhone = (phone) => {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length >= 10 && cleaned.length <= 11;
};

/**
 * Validates an email address format.
 *
 * @param {string} email — Email string to test
 * @returns {boolean}
 */
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

/**
 * Shows or hides the inline error message for a form field.
 *
 * @param {HTMLElement} field — Input/textarea element
 * @param {string|null} message — Error text, or null to clear
 */
const setFieldError = (field, message) => {
  const errorEl = document.getElementById(`${field.id}-error`);
  if (message) {
    field.classList.add('error');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add('visible');
    }
  } else {
    field.classList.remove('error');
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.remove('visible');
    }
  }
};

/**
 * Validates all contact form fields and returns whether the form is valid.
 *
 * @param {Object} fields — Map of field name to HTMLElement
 * @returns {boolean}
 */
const validateContactForm = (fields) => {
  let valid = true;

  if (!fields.name.value.trim() || fields.name.value.trim().length < 2) {
    setFieldError(fields.name, 'Por favor, informe seu nome completo.');
    valid = false;
  } else {
    setFieldError(fields.name, null);
  }

  if (!isValidEmail(fields.email.value.trim())) {
    setFieldError(fields.email, 'Informe um e-mail válido.');
    valid = false;
  } else {
    setFieldError(fields.email, null);
  }

  if (!isValidPhone(fields.phone.value)) {
    setFieldError(fields.phone, 'Informe um telefone válido com DDD.');
    valid = false;
  } else {
    setFieldError(fields.phone, null);
  }

  if (!fields.service.value) {
    setFieldError(fields.service, 'Selecione o serviço de interesse.');
    valid = false;
  } else {
    setFieldError(fields.service, null);
  }

  if (!fields.message.value.trim() || fields.message.value.trim().length < 10) {
    setFieldError(fields.message, 'Descreva sua necessidade (mínimo 10 caracteres).');
    valid = false;
  } else {
    setFieldError(fields.message, null);
  }

  return valid;
};

/**
 * Initializes the contact form with validation and simulated submission.
 * All inputs are sanitized before use.
 */
const initContactForm = () => {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const fields = {
    name:    document.getElementById('field-name'),
    email:   document.getElementById('field-email'),
    phone:   document.getElementById('field-phone'),
    service: document.getElementById('field-service'),
    message: document.getElementById('field-message'),
  };

  const successMsg  = document.getElementById('form-success');
  const submitBtn   = document.getElementById('form-submit');

  // Clear error on input change
  Object.values(fields).forEach(field => {
    if (!field) return;
    field.addEventListener('input', () => setFieldError(field, null));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!validateContactForm(fields)) return;

    // Build safe, sanitized payload
    const payload = {
      nome:     sanitizeInput(fields.name.value),
      email:    sanitizeInput(fields.email.value),
      telefone: sanitizeInput(fields.phone.value),
      servico:  sanitizeInput(fields.service.value),
      mensagem: sanitizeInput(fields.message.value),
    };

    // Build WhatsApp message with the form data
    const message = [
      '👋 Olá, MN Solar! Gostaria de solicitar um orçamento.',
      '',
      `👤 Nome: ${payload.nome}`,
      `📧 E-mail: ${payload.email}`,
      `📱 Telefone: ${payload.telefone}`,
      `🔧 Serviço: ${payload.servico}`,
      `💬 Mensagem: ${payload.mensagem}`,
    ].join('\n');

    const waUrl = `https://wa.me/5535988982793?text=${encodeURIComponent(message)}`;

    form.reset();

    if (successMsg) {
      successMsg.classList.add('visible');
      setTimeout(() => successMsg.classList.remove('visible'), 6000);
    }

    // Open WhatsApp via anchor click to bypass popup blockers
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });
};

/* ==========================================================================
   ACTIVE NAV LINK — highlight current section via IntersectionObserver
   ========================================================================== */

/**
 * Tracks which section is in view and highlights the matching nav link.
 */
const initActiveSectionTracking = () => {
  const sections    = document.querySelectorAll('[data-section]');
  const navLinks    = document.querySelectorAll('.navbar__nav-link[href^="#"]');
  const mobileLinks = document.querySelectorAll('.navbar__mobile-link[href^="#"]');

  if (!sections.length || !navLinks.length) return;

  const setActive = (id) => {
    [...navLinks, ...mobileLinks].forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
    });
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        setActive(entry.target.dataset.section);
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px' });

  sections.forEach(section => observer.observe(section));
};

/* ==========================================================================
   SCROLL-REVEAL — fade-in on scroll via IntersectionObserver
   ========================================================================== */

/**
 * Applies a CSS fade-in animation to elements with [data-reveal] attribute
 * when they enter the viewport.
 */
const initScrollReveal = () => {
  const elements = document.querySelectorAll('[data-reveal]');
  if (!elements.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -60px 0px', threshold: 0.1 });

  elements.forEach(el => {
    el.classList.add('reveal-ready');
    observer.observe(el);
  });
};

/* ==========================================================================
   PHONE MASK — format phone input as user types
   ========================================================================== */

/**
 * Applies a Brazilian phone number mask to the phone input field.
 * Accepts formats: (99) 9999-9999 or (99) 99999-9999
 */
const initPhoneMask = () => {
  const phoneInput = document.getElementById('field-phone');
  if (!phoneInput) return;

  phoneInput.addEventListener('input', () => {
    let value = phoneInput.value.replace(/\D/g, '');

    if (value.length > 11) value = value.slice(0, 11);

    if (value.length > 10) {
      value = value.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
    } else if (value.length > 6) {
      value = value.replace(/^(\d{2})(\d{4})(\d+)$/, '($1) $2-$3');
    } else if (value.length > 2) {
      value = value.replace(/^(\d{2})(\d+)$/, '($1) $2');
    }

    phoneInput.value = value;
  });
};

/* ==========================================================================
   INIT — run all modules on DOM ready
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initNavbarScroll();
  initMobileMenu();
  initContactForm();
  initActiveSectionTracking();
  initScrollReveal();
  initPhoneMask();
});

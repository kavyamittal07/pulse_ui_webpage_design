/**
 * PulseUI — script.js
 * Project 3: Interactive Web Elements
 * DecodeLabs · Batch 2026
 *
 * Engineering Standards (from the slides):
 *  - const  → DOM references & immutable values (default)
 *  - let    → mutable state variables only
 *  - var    → never used
 *  - js-    prefix → JavaScript hooks on HTML elements
 *  - is-    prefix → visual state classes toggled by JS
 *  - Strict separation of behavior (JS) and presentation (CSS)
 *  - textContent for safe DOM updates (never innerHTML with user data)
 *  - addEventListener over inline handlers
 */

'use strict';

/* ════════════════════════════════════════════════════════════
   UTILITY
   ════════════════════════════════════════════════════════════ */
const $ = (selector, ctx = document) => ctx.querySelector(selector);
const $$ = (selector, ctx = document) => [...ctx.querySelectorAll(selector)];


/* ════════════════════════════════════════════════════════════
   1. DARK MODE TOGGLE
   Case Study from Slide 16:
   INPUT  → click on .js-theme-toggle
   PROCESS → check current theme, flip boolean, save to localStorage
   OUTPUT  → toggle data-theme attribute on <html>, update label
   ════════════════════════════════════════════════════════════ */
(function initThemeToggle() {
  const toggleBtn  = $('.js-theme-toggle');
  const themeLabel = $('.js-theme-label');
  if (!toggleBtn) return;

  // STATE — read persisted preference
  let isDark = localStorage.getItem('theme') === 'dark';

  function applyTheme(dark) {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    toggleBtn.setAttribute('aria-pressed', String(dark));
    if (themeLabel) themeLabel.textContent = dark ? 'Dark' : 'Light';
    localStorage.setItem('theme', dark ? 'dark' : 'light');

    // Feed IPO Visualizer
    updateIPOVisualizer({
      event: 'click',
      target: '.js-theme-toggle',
      value: dark ? 'dark' : 'light',
      action: 'toggle theme state',
      before: dark ? 'light' : 'dark',
      after:  dark ? 'dark'  : 'light',
      dom: 'setAttribute()',
      element: '<html>',
      cls: `data-theme="${dark ? 'dark' : 'light'}"`,
    });
  }

  // INPUT: wire the nerve
  toggleBtn.addEventListener('click', () => {
    isDark = !isDark;
    applyTheme(isDark);
  });

  // Apply on page load (no animation flash)
  if (isDark) applyTheme(true);
})();


/* ════════════════════════════════════════════════════════════
   2. COUNTER
   Demonstrates: let state, DOM text update, classList.add
   ════════════════════════════════════════════════════════════ */
(function initCounter() {
  const display  = $('.js-counter-value');
  const incBtn   = $('.js-counter-inc');
  const decBtn   = $('.js-counter-dec');
  const resetBtn = $('.js-counter-reset');
  if (!display || !incBtn) return;

  // STATE
  let count = 0;

  function render() {
    display.textContent = count;

    // Color feedback based on state
    display.style.color = count > 0
      ? 'var(--accent-3)'
      : count < 0
        ? 'var(--accent-err)'
        : 'var(--accent)';

    // Micro-animation
    display.classList.remove('bump');
    void display.offsetWidth; // force reflow to restart animation
    display.classList.add('bump');
  }

  // INPUT → PROCESS → OUTPUT
  incBtn.addEventListener('click', () => {
    count++;
    render();
  });

  decBtn.addEventListener('click', () => {
    count--;
    render();
  });

  resetBtn.addEventListener('click', () => {
    count = 0;
    render();
  });
})();


/* ════════════════════════════════════════════════════════════
   3. TAB SWITCHER
   Demonstrates: classList.toggle('is-active'), aria-selected
   ════════════════════════════════════════════════════════════ */
(function initTabs() {
  const tabBtns   = $$('.js-tab-btn');
  const tabPanels = $$('.tab-panel');
  if (!tabBtns.length) return;

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.tab;

      // Deactivate all
      tabBtns.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanels.forEach((p) => p.classList.remove('is-active'));

      // Activate clicked
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');

      const panel = $(`#tab-${targetId}`);
      if (panel) panel.classList.add('is-active');
    });

    // Keyboard navigation (arrow keys)
    btn.addEventListener('keydown', (e) => {
      const idx = tabBtns.indexOf(btn);
      if (e.key === 'ArrowRight') tabBtns[(idx + 1) % tabBtns.length]?.focus();
      if (e.key === 'ArrowLeft')  tabBtns[(idx - 1 + tabBtns.length) % tabBtns.length]?.focus();
    });
  });
})();


/* ════════════════════════════════════════════════════════════
   4. ACCORDION
   Demonstrates: classList.toggle, aria-expanded, max-height trick
   ════════════════════════════════════════════════════════════ */
(function initAccordion() {
  const triggers = $$('.js-accordion-trigger');
  if (!triggers.length) return;

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const isOpen    = trigger.getAttribute('aria-expanded') === 'true';
      const panelId   = trigger.getAttribute('aria-controls');
      const panel     = $(`#${panelId}`);
      if (!panel) return;

      // Close all others (one-open policy)
      triggers.forEach((t) => {
        if (t !== trigger) {
          t.setAttribute('aria-expanded', 'false');
          const p = $(`#${t.getAttribute('aria-controls')}`);
          if (p) p.classList.remove('is-open');
        }
      });

      // Toggle current
      const nowOpen = !isOpen;
      trigger.setAttribute('aria-expanded', String(nowOpen));
      panel.classList.toggle('is-open', nowOpen);

      // Feed IPO Visualizer
      updateIPOVisualizer({
        event: 'click',
        target: '.js-accordion-trigger',
        value: trigger.querySelector('span')?.textContent ?? '—',
        action: 'toggle accordion open/close',
        before: isOpen ? 'is-open' : 'closed',
        after:  nowOpen ? 'is-open' : 'closed',
        dom: 'classList.toggle()',
        element: `.accordion-panel#${panelId}`,
        cls: 'is-open',
      });
    });
  });
})();


/* ════════════════════════════════════════════════════════════
   5. DYNAMIC LIST
   Demonstrates: document.createElement(), appendChild(), event delegation
   ════════════════════════════════════════════════════════════ */
(function initDynamicList() {
  const input   = $('.js-list-input');
  const addBtn  = $('.js-list-add');
  const list    = $('.js-dynamic-list');
  if (!input || !addBtn || !list) return;

  function createListItem(text) {
    // Build node in memory (never innerHTML with user text → XSS risk)
    const li  = document.createElement('li');
    li.classList.add('list-item');

    const span = document.createElement('span');
    span.textContent = text; // SAFE: textContent, not innerHTML

    const btn = document.createElement('button');
    btn.classList.add('list-delete', 'js-list-delete');
    btn.setAttribute('aria-label', `Remove ${text}`);
    btn.textContent = '✕';

    li.appendChild(span);
    li.appendChild(btn);
    return li;
  }

  function addItem() {
    const text = input.value.trim();
    if (!text) {
      input.focus();
      input.style.borderColor = 'var(--accent-err)';
      setTimeout(() => (input.style.borderColor = ''), 1500);
      return;
    }

    const item = createListItem(text);
    list.appendChild(item);
    input.value = '';
    input.focus();
  }

  // INPUT: button click
  addBtn.addEventListener('click', addItem);

  // INPUT: Enter key in input
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addItem();
  });

  // INPUT: delete via event delegation (handles dynamic items too)
  list.addEventListener('click', (e) => {
    const del = e.target.closest('.js-list-delete');
    if (!del) return;
    const item = del.closest('.list-item');
    if (!item) return;

    // Animate out
    item.style.transition = 'opacity .2s, transform .2s';
    item.style.opacity = '0';
    item.style.transform = 'translateX(20px)';
    setTimeout(() => item.remove(), 200);
  });
})();


/* ════════════════════════════════════════════════════════════
   6. LIVE FORM VALIDATION
   Demonstrates: input events, classList state classes, textContent msgs
   ════════════════════════════════════════════════════════════ */
(function initFormValidation() {
  const form       = $('.js-live-form');
  const submitBtn  = $('.js-form-submit');
  const resultDiv  = $('.js-form-result');
  const strengthBar = $('.js-strength-bar');
  if (!form) return;

  const validators = {
    username: (val) => {
      if (!val) return { ok: false, msg: 'Username is required' };
      if (val.length < 3) return { ok: false, msg: `${3 - val.length} more chars needed` };
      if (!/^[a-zA-Z0-9_]+$/.test(val)) return { ok: false, msg: 'Letters, numbers & _ only' };
      return { ok: true, msg: '✓ Username looks good' };
    },
    email: (val) => {
      if (!val) return { ok: false, msg: 'Email is required' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return { ok: false, msg: 'Enter a valid email' };
      return { ok: true, msg: '✓ Valid email' };
    },
    password: (val) => {
      if (!val) return { ok: false, msg: 'Password is required', strength: 0 };
      if (val.length < 8) return { ok: false, msg: `${8 - val.length} more chars needed`, strength: 1 };
      if (!/\d/.test(val)) return { ok: false, msg: 'Add at least one number', strength: 2 };
      if (val.length >= 12 && /[!@#$%^&*]/.test(val)) return { ok: true, msg: '✓ Strong password', strength: 4 };
      return { ok: true, msg: '✓ Good password', strength: 3 };
    },
    confirm: (val) => {
      const pw = $('#reg-password');
      if (!val) return { ok: false, msg: 'Please confirm your password' };
      if (pw && val !== pw.value) return { ok: false, msg: 'Passwords do not match' };
      return { ok: true, msg: '✓ Passwords match' };
    },
  };

  function validateField(fieldGroup) {
    const input     = fieldGroup.querySelector('.js-input');
    const msgEl     = fieldGroup.querySelector('.field-msg');
    const fieldName = fieldGroup.dataset.field;
    if (!input || !msgEl || !validators[fieldName]) return true;

    const result = validators[fieldName](input.value.trim());

    fieldGroup.classList.toggle('is-valid',   result.ok);
    fieldGroup.classList.toggle('is-invalid', !result.ok);
    msgEl.textContent = result.msg; // SAFE: textContent

    // Password strength bar
    if (fieldName === 'password' && strengthBar) {
      strengthBar.className = `strength-bar${result.strength ? ' s' + result.strength : ''}`;
    }
    return result.ok;
  }

  // INPUT: live validation on each field
  $$('.js-field', form).forEach((fg) => {
    const input = fg.querySelector('.js-input');
    if (!input) return;
    input.addEventListener('input',  () => validateField(fg));
    input.addEventListener('blur',   () => validateField(fg));
  });

  // INPUT: form submit
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const allValid = $$('.js-field', form).every((fg) => validateField(fg));

    if (resultDiv) {
      resultDiv.className = allValid ? 'form-result is-success' : 'form-result is-error';
      resultDiv.textContent = allValid
        ? '✓ Account created! Welcome to PulseUI.'
        : '✕ Please fix the errors above.';
    }

    if (allValid) {
      submitBtn.textContent = 'Created ✓';
      submitBtn.disabled = true;
    }
  });
})();


/* ════════════════════════════════════════════════════════════
   7. GALLERY LIGHTBOX
   Demonstrates: modal open/close, keyboard navigation, aria-hidden
   ════════════════════════════════════════════════════════════ */
(function initGallery() {
  const thumbs   = $$('.js-gallery-open');
  const lightbox = $('.js-lightbox');
  const backdrop = $('.js-lightbox-backdrop');
  const closeBtn = $('.js-lightbox-close');
  const prevBtn  = $('.js-lightbox-prev');
  const nextBtn  = $('.js-lightbox-next');
  const visual   = $('.js-lightbox-visual');
  const titleEl  = $('.js-lightbox-title');
  const descEl   = $('.js-lightbox-desc');
  const counterEl = $('.js-lightbox-counter');
  if (!lightbox || !thumbs.length) return;

  // STATE
  let currentIndex = 0;

  const GALLERY_DATA = [
    { label: 'HTML',  icon: '&lt;/&gt;', cls: 'gp-1', desc: 'The structural scaffolding. The bones of every webpage, parsed by the browser into the DOM tree.' },
    { label: 'CSS',   icon: '{ }',       cls: 'gp-2', desc: 'The visual identity. CSS defines presentation; JavaScript controls which CSS classes are applied.' },
    { label: 'JS',    icon: '( )',       cls: 'gp-3', desc: 'The nervous system. Event listeners, state management, and DOM mutations bring pages to life.' },
    { label: 'DOM',   icon: '⬡',         cls: 'gp-4', desc: 'The living map. The browser rebuilds this object tree every page load. JavaScript reads and mutates it.' },
  ];

  function showItem(index) {
    const data = GALLERY_DATA[index];
    if (!data) return;

    currentIndex = index;

    // OUTPUT: mutate DOM safely
    if (visual) {
      visual.className = `lightbox-visual ${data.cls}`;
      visual.innerHTML = `<span style="font-family:'JetBrains Mono',monospace;font-size:2.5rem;color:#fff;">${data.icon}</span>`;
    }
    if (titleEl)   titleEl.textContent   = data.label;
    if (descEl)    descEl.textContent    = data.desc;
    if (counterEl) counterEl.textContent = `${index + 1} / ${GALLERY_DATA.length}`;
  }

  function openLightbox(index) {
    showItem(index);
    lightbox.classList.add('is-open');
    backdrop.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    closeBtn?.focus();
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    // Return focus to the opener
    thumbs[currentIndex]?.focus();
  }

  // INPUT: open on thumb click
  thumbs.forEach((thumb) => {
    thumb.addEventListener('click', () => {
      openLightbox(Number(thumb.dataset.index));
    });
  });

  // INPUT: navigation
  closeBtn?.addEventListener('click', closeLightbox);
  backdrop?.addEventListener('click', closeLightbox);
  prevBtn?.addEventListener('click', () => showItem((currentIndex - 1 + GALLERY_DATA.length) % GALLERY_DATA.length));
  nextBtn?.addEventListener('click', () => showItem((currentIndex + 1) % GALLERY_DATA.length));

  // INPUT: keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape')     closeLightbox();
    if (e.key === 'ArrowLeft')  showItem((currentIndex - 1 + GALLERY_DATA.length) % GALLERY_DATA.length);
    if (e.key === 'ArrowRight') showItem((currentIndex + 1) % GALLERY_DATA.length);
  });
})();


/* ════════════════════════════════════════════════════════════
   8. TWEET CHARACTER COUNTER
   Demonstrates: input event, live DOM update, SVG ring progress
   ════════════════════════════════════════════════════════════ */
(function initTweetCounter() {
  const textarea  = $('.js-tweet-input');
  const remaining = $('.js-tweet-remaining');
  const ring      = $('.js-tweet-ring');
  const postBtn   = $('.js-tweet-post');
  if (!textarea || !remaining) return;

  const MAX = 280;

  function update() {
    const len  = textarea.value.length;
    const left = MAX - len;
    const pct  = (len / MAX) * 100;

    // OUTPUT: safe textContent update
    remaining.textContent = left;

    // Color state classes
    remaining.classList.toggle('is-warn',  left <= 20 && left > 0);
    remaining.classList.toggle('is-error', left <= 0);

    // SVG ring progress
    if (ring) {
      const offset = 100 - Math.min(pct, 100);
      ring.style.strokeDashoffset = offset;
      ring.style.stroke = left <= 0 ? 'var(--accent-err)' : left <= 20 ? 'var(--accent-warn)' : 'var(--accent-2)';
    }

    // Enable/disable post button
    if (postBtn) postBtn.disabled = (len === 0 || left < 0);
  }

  // INPUT: real-time as user types
  textarea.addEventListener('input', update);

  postBtn?.addEventListener('click', () => {
    if (!textarea.value.trim()) return;
    postBtn.textContent = 'Posted ✓';
    postBtn.disabled = true;
    textarea.value = '';
    setTimeout(() => {
      postBtn.textContent = 'Post';
      postBtn.disabled = true;
      update();
    }, 2000);
  });
})();


/* ════════════════════════════════════════════════════════════
   9. STAR RATING
   Demonstrates: mouseover/click events, data attributes, const state object
   ════════════════════════════════════════════════════════════ */
(function initStarRating() {
  const starGroups = $$('.js-stars');
  if (!starGroups.length) return;

  // STATE — stored as a plain object, not in DOM
  const ratings = {};

  const LABELS = ['', 'Beginner', 'Learning', 'Competent', 'Proficient', 'Expert'];

  starGroups.forEach((group) => {
    const skill   = group.dataset.skill;
    const stars   = $$('.js-star', group);
    const resultEl = group.closest('.rating-row')?.querySelector('.js-rating-result');

    ratings[skill] = 0;

    function renderStars(hoverVal = null) {
      const active = hoverVal ?? ratings[skill];
      stars.forEach((star) => {
        const val = Number(star.dataset.value);
        star.classList.toggle('is-active', val <= active && hoverVal === null);
        star.classList.toggle('is-hover',  val <= active && hoverVal !== null);
      });
    }

    // INPUT: hover preview
    stars.forEach((star) => {
      star.addEventListener('mouseenter', () => renderStars(Number(star.dataset.value)));
      star.addEventListener('mouseleave', () => renderStars());

      // INPUT: click to commit rating
      star.addEventListener('click', () => {
        ratings[skill] = Number(star.dataset.value);
        renderStars();

        // OUTPUT: update result label
        if (resultEl) {
          resultEl.textContent = LABELS[ratings[skill]] ?? '—';
        }
      });
    });
  });
})();


/* ════════════════════════════════════════════════════════════
   10. IPO VISUALIZER
   Shows the Input → Process → Output loop tracing
   ════════════════════════════════════════════════════════════ */
function updateIPOVisualizer(data) {
  // INPUT stage
  const setEl = (sel, val) => {
    const el = $(sel);
    if (el) el.textContent = val ?? '—';
  };

  setEl('.js-ipo-event',   data.event);
  setEl('.js-ipo-target',  data.target);
  setEl('.js-ipo-value',   data.value);
  setEl('.js-ipo-action',  data.action);
  setEl('.js-ipo-before',  data.before);
  setEl('.js-ipo-after',   data.after);
  setEl('.js-ipo-dom',     data.dom);
  setEl('.js-ipo-element', data.element);
  setEl('.js-ipo-class',   data.cls);

  // Flash each stage in sequence
  const stages = ['stage-input', 'stage-process', 'stage-output'];
  stages.forEach((id, i) => {
    const stage = $(`#${id}`);
    if (!stage) return;
    setTimeout(() => {
      stage.classList.add('is-active');
      setTimeout(() => stage.classList.remove('is-active'), 800);
    }, i * 300);
  });
}

(function initIPOVisualizer() {
  const btns = $$('.js-ipo-btn');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;

      if (action === 'theme') {
        // Trigger the theme toggle
        $('.js-theme-toggle')?.click();

      } else if (action === 'counter') {
        // Manually trigger a counter increment & trace it
        const counterVal = $('.js-counter-value');
        const currentText = counterVal?.textContent ?? '0';
        const current = parseInt(currentText, 10);
        $('.js-counter-inc')?.click();
        updateIPOVisualizer({
          event: 'click (btn)',
          target: '.js-ipo-btn[counter]',
          value: 'increment',
          action: 'count + 1',
          before: String(current),
          after:  String(current + 1),
          dom: 'textContent =',
          element: '.js-counter-value',
          cls: '.bump (animation)',
        });

      } else if (action === 'accordion') {
        // Open first closed accordion
        const closedTrigger = $$('.js-accordion-trigger').find(
          (t) => t.getAttribute('aria-expanded') === 'false'
        );
        if (closedTrigger) {
          closedTrigger.click();
          updateIPOVisualizer({
            event: 'click (btn)',
            target: '.js-ipo-btn[accordion]',
            value: closedTrigger.querySelector('span')?.textContent ?? '—',
            action: 'open accordion panel',
            before: 'closed',
            after:  'is-open',
            dom: 'classList.toggle()',
            element: `.accordion-panel#${closedTrigger.getAttribute('aria-controls')}`,
            cls: 'is-open',
          });
        }
      }
    });
  });
})();


/* ════════════════════════════════════════════════════════════
   11. SCROLL-REVEAL (progressive enhancement)
   ════════════════════════════════════════════════════════════ */
(function initScrollReveal() {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const style = document.createElement('style');
  style.textContent = `
    .reveal-el {
      opacity: 0;
      transform: translateY(24px);
      transition: opacity .55s cubic-bezier(.25,.46,.45,.94),
                  transform .55s cubic-bezier(.25,.46,.45,.94);
    }
    .reveal-el.in-view { opacity: 1; transform: none; }
  `;
  document.head.appendChild(style);

  const targets = $$('.demo-card, .theory-card, .ipo-stage');
  targets.forEach((el, i) => {
    el.classList.add('reveal-el');
    const siblings = el.parentElement.querySelectorAll('.reveal-el');
    const idx = [...siblings].indexOf(el);
    el.style.transitionDelay = `${idx * 0.07}s`;
  });

  const observer = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        observer.unobserve(e.target);
      }
    }),
    { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
  );
  targets.forEach((el) => observer.observe(el));
})();


/* ════════════════════════════════════════════════════════════
   12. SMOOTH SCROLL + ACTIVE NAV
   ════════════════════════════════════════════════════════════ */
(function initNav() {
  // Smooth scroll for anchor links
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const target = $(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Active nav highlighting on scroll
  const navLinks = $$('.nav-link[href^="#"]');
  const sections = navLinks
    .map((l) => $(l.getAttribute('href')))
    .filter(Boolean);

  if (!sections.length) return;

  const style = document.createElement('style');
  style.textContent = `.nav-link.is-current { color: var(--accent) !important; }`;
  document.head.appendChild(style);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((l) => {
          l.classList.toggle('is-current', l.getAttribute('href') === `#${id}`);
        });
      });
    },
    { rootMargin: '-40% 0px -40% 0px' }
  );
  sections.forEach((s) => observer.observe(s));
})();
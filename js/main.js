// Form delivery: the site's own form backend (PocketBase on the studio server).
// Source and settings: _backend/ in this repository.
const FORM = { endpoint: "https://smarthomedb.ericolsen.studio/api/form/send", timeoutMs: 20000 };

// POSTs a form as JSON. Resolves only when the backend confirms the message was
// delivered; a slow or failed request rejects so the page can show the phone number.
async function sendForm(form) {
  const data = {};
  new FormData(form).forEach((value, key) => {
    data[key] = key in data ? data[key] + ', ' + value : value;
  });
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), FORM.timeoutMs) : null;
  let res;
  let out = {};
  try {
    res = await fetch(FORM.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
      signal: ctl ? ctl.signal : undefined,
    });
    try { out = await res.json(); } catch (err) { /* non-JSON reply fails below */ }
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (!res.ok || !out || out.ok !== true) {
    const failure = new Error('Form submission failed');
    // The backend's own explanation (e.g. a mistyped email address), when it gave one.
    if (out && typeof out.error === 'string' && out.error) failure.serverMessage = out.error;
    throw failure;
  }
  return out;
}

// Set current year in footer
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Mobile nav toggle
const hamburger = document.querySelector('.nav-hamburger');
const navLinks = document.querySelector('.nav-links');

hamburger?.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
});

// Close mobile nav on link click
navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    hamburger?.setAttribute('aria-expanded', 'false');
  });
});

// Smooth-scroll offset for sticky nav
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');
    if (href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    const offset = 72;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  });
});

// Contact form: sent by sendForm() so the page never reloads and delivery is
// confirmed; with JS off the form still posts to its action= (the same backend).
const form = document.getElementById('contact-form');
const successAlert = document.getElementById('form-success');
const errorAlert = document.getElementById('form-error');
const submitBtn = document.getElementById('submit-btn');
const errorDefault = errorAlert ? errorAlert.textContent : '';

function showAlert(el) {
  [successAlert, errorAlert].forEach((a) => { if (a) a.hidden = true; });
  if (!el) return;
  el.hidden = false;
  setTimeout(() => {
    el.style.transition = 'opacity 0.5s';
    el.style.opacity = '0';
    setTimeout(() => { el.hidden = true; el.style.opacity = ''; el.style.transition = ''; }, 500);
  }, 6000);
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault();

  // Native validation for required fields.
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  submitBtn.disabled = true;
  const originalLabel = submitBtn.textContent;
  submitBtn.textContent = 'Sending…';

  try {
    await sendForm(form);
    form.reset();
    showAlert(successAlert);
  } catch (err) {
    // The backend's reason when it gave one, else the standing message with the phone number.
    if (errorAlert) errorAlert.textContent = err && err.serverMessage ? '⚠️ ' + err.serverMessage : errorDefault;
    showAlert(errorAlert);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalLabel;
  }
});

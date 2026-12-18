(() => {
  const toggle = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('#site-nav');
  function closeMenu() { nav?.classList.remove('is-open'); toggle?.setAttribute('aria-expanded', 'false'); }
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open);
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav?.classList.contains('is-open')) { closeMenu(); toggle?.focus(); } });
  document.addEventListener('click', event => { if (!event.target.closest('.site-header')) closeMenu(); });
  const form = document.querySelector('[data-lead-form]');
  if (!form) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'contact-dialog';
  dialog.setAttribute('aria-labelledby', 'request-title');
  dialog.innerHTML = '<header class="request-header"><h2 id="request-title" tabindex="-1">Обсудить проект</h2><button class="request-close" type="button" aria-label="Закрыть окно обращения">×</button></header><div class="request-scroll"></div>';
  dialog.append(document.querySelector('#contact .contact-channels').cloneNode(true));
  document.body.append(dialog);
  const scrollArea = dialog.querySelector('.request-scroll');
  const title = dialog.querySelector('#request-title');
  const external = document.createElement('a');
  external.className = 'request-external';
  external.target = '_blank';
  external.rel = 'noopener noreferrer';
  external.textContent = 'Открыть форму отдельно ↗';
  scrollArea.before(external);
  const dataNote = document.querySelector('#contact .request-data');
  if (dataNote) {
    const notice = dataNote.cloneNode(true);
    notice.open = false;
    scrollArea.prepend(notice);
  }
  const frame = document.createElement('iframe');
  frame.title = 'Заявка на обсуждение проекта — LEONTIEVA MEDIA';
  frame.className = 'request-frame';
  frame.referrerPolicy = 'no-referrer';
  frame.width = '100%';
  frame.height = '780';
  function loadRequest(url) {
    external.href = url.href;
    url.searchParams.set('iframe', '1');
    url.searchParams.set('theme', 'light');
    if (!frame.isConnected) {
      // Yandex's embed helper sizes this single frame, only after the visitor asks.
      const resize = document.createElement('script');
      resize.src = 'https://forms.yandex.ru/_static/embed.js';
      resize.referrerPolicy = 'no-referrer';
      document.head.append(resize);
      frame.name = 'ya-form-' + url.pathname.split('/').filter(Boolean).pop();
      frame.src = url.href;
      scrollArea.append(frame);
    } else if (frame.src !== url.href) {
      frame.height = '780';
      frame.src = url.href;
    }
  }
  const topics = {
    'Участие на ТВ': 'Обсудить эфир',
    'Видеоинтервью': 'Обсудить интервью',
    'Публичная позиция': 'Обсудить выступление',
    'Коммуникации проекта': 'Обсудить проект',
    'Репутация и публичность': 'Обсудить стратегию'
  };
  let opener;
  let originalScroll = 0;
  let closeTimer;
  const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('effects-off');
  function finishClose() {
    clearTimeout(closeTimer);
    dialog.close();
    document.documentElement.classList.remove('contact-modal-open');
    dialog.classList.remove('is-closing');
    window.scrollTo({ top: originalScroll, behavior: 'instant' });
    opener?.focus({ preventScroll: true });
  }
  function closeDialog() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    if (motionOff()) finishClose();
    else {
      dialog.classList.add('is-closing');
      closeTimer = setTimeout(finishClose, 180);
    }
  }
  // A cross-origin form may clip its consent text on narrow screens. Preserve
  // the native link so browser Back, open-in-new-tab and no-referrer still work.
  const narrow = matchMedia('(max-width: 520px)');
  const entries = document.querySelectorAll('a[href="#contact"], a[data-lead-form]');
  function setFormRoutes() {
    entries.forEach(link => {
      if (!link.dataset.format || !form.requestURL) return;
      link.href = narrow.matches ? form.requestURL(link.dataset.format).href : '#contact';
      link.referrerPolicy = 'no-referrer';
    });
  }
  if (form.requestURL) setFormRoutes();
  else document.addEventListener('DOMContentLoaded', setFormRoutes, { once: true });
  narrow.addEventListener?.('change', setFormRoutes);
  entries.forEach(link => link.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (narrow.matches) { closeMenu(); return; }
    const format = link.dataset.format || '';
    if (typeof dialog.showModal !== 'function' || !form.requestURL) return;
    event.preventDefault();
    if (dialog.open) return;
    closeMenu();
    opener = link;
    originalScroll = window.scrollY;
    title.textContent = link.dataset.title || topics[format] || document.getElementById('contact-title').textContent;
    document.documentElement.classList.add('contact-modal-open');
    dialog.showModal();
    loadRequest(form.requestURL(format));
    scrollArea.scrollTop = 0;
    title.focus({ preventScroll: true });
  }));
  dialog.querySelector('.request-close').addEventListener('click', closeDialog);
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:not([disabled]), summary, a[href], iframe, input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]')].filter(el => el.getClientRects().length);
    const first = controls[0];
    const last = controls[controls.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === title)) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault(); first?.focus();
    }
  });
  let backdropPress = false;
  dialog.addEventListener('pointerdown', event => { backdropPress = event.target === dialog; });
  dialog.addEventListener('click', event => { if (event.target === dialog && backdropPress) closeDialog(); });
})();

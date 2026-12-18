(() => {
  'use strict';
  const origin = 'https://leontieva.media';
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const pages = ['/', '/card/', '/interview/', '/strategy/', '/support/', '/practice/editorial-case/'];
  if (location.origin !== origin || !pages.includes(path) || window.top !== window ||
      document.getElementById('lm-statistics')) return;

  const id = 115197912;
  const key = 'lm:metrika:115197912:v1';
  const page = origin + path;
  let script;
  let ready = false;
  let running = false;
  let blocked = false;

  function preference() {
    if (blocked) return 'off';
    try {
      const choice = localStorage.getItem(key);
      return choice === 'on' || choice === 'off' ? choice : null;
    } catch {
      return null;
    }
  }

  const area = document.createElement('div');
  area.id = 'lm-statistics';
  area.innerHTML = `
    <details>
      <summary><span aria-live="polite">Статистика посещений</span></summary>
      <div class="lm-stat-panel">
        <p>Разрешить Яндекс Метрике считать посещения? Она использует cookie и получает адрес раздела, IP-адрес и данные браузера. Выбор можно изменить здесь в любое время.</p>
        <div class="lm-stat-actions">
          <button type="button" value="on">Разрешить</button>
          <button type="button" value="off">Отказаться</button>
        </div>
      </div>
    </details>`;
  document.body.append(area);
  const details = area.querySelector('details');
  const summary = area.querySelector('summary');
  const label = area.querySelector('span');

  // Only a page view. Form submissions and contact-link clicks are not measured.
  function count() {
    if (running || preference() !== 'on') return;
    if (!ready) {
      if (script) return;
      window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
      window.ym.l = Date.now();
      script = document.createElement('script');
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + id;
      // Queue no calls before load. A withdrawal during loading cancels the view.
      script.onload = () => { ready = true; count(); };
      script.onerror = () => { script.remove(); script = null; };
      document.head.append(script);
      return;
    }
    running = true;
    window.ym(id, 'init', {
      defer: true, url: page, referrer: '', sendTitle: false,
      clickmap: false, trackLinks: false, trackHash: false, accurateTrackBounce: false,
      webvisor: false, childIframe: false, ecommerce: false, disableYtm: true
    });
    window.ym(id, 'hit', page, { referer: '', title: '' });
  }

  function render() {
    const choice = preference();
    details.open = !choice;
    label.textContent = blocked ? 'Статистика отключена · браузер не сохранил выбор'
      : choice === 'on' ? 'Статистика разрешена · изменить'
      : choice === 'off' ? 'Статистика отключена · изменить'
      : 'Статистика посещений';
    if (choice === 'on') count();
    else if (running) {
      running = false;
      window.ym(id, 'destruct');
    }
  }

  for (const button of area.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      blocked = false;
      try {
        localStorage.setItem(key, button.value);
        blocked = preference() !== button.value;
      } catch {
        blocked = true;
      }
      // A failed write must never grant consent or restore a previous "on".
      if (blocked) {
        try { localStorage.removeItem(key); } catch { /* Storage is disabled. */ }
      }
      render();
      summary.focus({ preventScroll: true });
    });
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) render();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) render(); });
  render();
})();

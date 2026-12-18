(() => {
  const email = "pr@leontieva-media.ru";
  // Read only short campaign tags. Visitor answers stay inside Yandex Forms.
  // Never copy a full URL, search query, click identifier or form data to storage.
  const pageNames = {
    '/': 'Главная', '/card/': 'Визитка Елены', '/interview/': 'ТВ и интервью',
    '/support/': 'Дополнительные услуги', '/strategy/': 'Стратегия',
    '/practice/editorial-case/': 'История об интервью'
  };
  const path = window.location.pathname.replace(/index\.html$/, '');
  const page = pageNames[path] || 'LEONTIEVA MEDIA';
  const key = 'lm.visit.v1';
  const keys = ['source', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  function campaign(search) {
    const params = new URLSearchParams(search);
    const result = new URLSearchParams();
    for (const name of keys) {
      const value = params.get(name) || '';
      if (/^[\p{L}\p{N}_. -]{1,64}$/u.test(value) && !/^(?:\d[ .-]*){10,}$/.test(value)) {
        if (value.trim()) result.set(name, value.trim());
      }
    }
    if (!result.toString() && params.get('wish') === 'new-year') result.set('source', 'new-year');
    return result;
  }

  function visitSource() {
    let tags = campaign(window.location.search);
    let ref = null;
    try { if (document.referrer) ref = new URL(document.referrer); } catch { /* No referrer information. */ }
    const internal = ref && ref.origin === window.location.origin;
    // Recognise only a few public sources. Never send the referrer URL.
    if (internal && !tags.toString()) tags = campaign(ref.search);
    if (ref && !internal && !tags.toString()) {
      const host = ref.hostname.replace(/^www\./, '');
      if (['yandex.ru', 'ya.ru', 'google.ru', 'google.com', 'vk.com', 't.me', 'leontev.pro', 'avito.ru'].includes(host)) {
        tags.set('source', host);
      }
    }
    // Keep only non-personal tags across internal navigation in this tab.
    const now = Date.now();
    const fromCard = internal && ref.pathname === '/card/' && tags.get('source') === 'card';
    if (fromCard) {
      const original = campaign(ref.search);
      for (const [name, value] of original) if (name !== 'source' && !tags.has(name)) tags.set(name, value);
    }
    try {
      const store = window.sessionStorage;
      if (!tags.toString() && (internal || window.performance?.getEntriesByType?.('navigation')[0]?.type === 'reload')) {
        const saved = JSON.parse(store.getItem(key) || 'null');
        if (saved && saved.until > now) tags = campaign(saved.tags);
      }
      if (!tags.toString() && path === '/card/') tags.set('source', 'card');
      if (tags.toString()) store.setItem(key, JSON.stringify({tags: tags.toString(), until: now + 1800000}));
      else store.removeItem(key);
    } catch { /* Private browsing can disable storage. Current URL tags still work. */ }
    const codes = Array.from(tags, ([name, value]) => name + '=' + value);
    if (tags.get('source') === 'card') codes.unshift('визитка Елены');
    if (tags.get('source') === 'new-year') codes.unshift('новогодняя открытка');
    return codes.join(' · ') || (path === '/card/' ? 'визитка Елены' : 'не определён');
  }
  const source = visitSource();
  const entry = document.querySelector('[data-lead-form]');
  if (entry) {
    const endpoint = new URL(entry.href);
    entry.requestURL = topic => {
      const url = new URL(endpoint.href);
      url.searchParams.set('lm_source', [source, page, topic || entry.dataset.topic || 'Обсудить проект'].join(' · '));
      return url;
    };
    entry.href = entry.requestURL().href;
  }
  const attribution = 'Источник: ' + source + '\nРаздел: ' + page;
  const mailto = (subject, body) => 'mailto:' + email + '?subject=' +
    encodeURIComponent(subject.replace(/[\r\n]+/g, ' ')) + '&body=' + encodeURIComponent(body);

  // An intent tells us what was clicked, never that a message arrived.
  function intent(type) {
    window.dispatchEvent(new CustomEvent('leontieva:contact-intent', {
      detail: { type, source, page, received: false }
    }));
  }
  document.querySelectorAll('.contact-channels a[href]').forEach(link => {
    const href = link.getAttribute('href');
    let type;
    if (href === 'mailto:' + email) {
      type = 'email_link';
      link.href = mailto('Обращение с сайта LEONTIEVA MEDIA', 'Елена, здравствуйте!\n\n\n' + attribution);
    } else if (href === 'https://t.me/leontevalena') {
      type = 'telegram_click';
    } else if (href.startsWith('tel:')) {
      type = 'phone_click';
    } else return;
    link.addEventListener('click', () => intent(type));
  });
})();

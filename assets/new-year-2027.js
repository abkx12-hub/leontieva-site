// Season boundaries are midnight in Moscow (UTC+3). The normal cover requires no JS.
(() => {
  const now = Date.now();
  const jan1 = Date.UTC(2026, 11, 31, 21);
  const festive = now >= Date.UTC(2026, 10, 30, 21) && now < Date.UTC(2027, 0, 14, 21);
  if (festive) document.documentElement.classList.add('festive');

  document.addEventListener('DOMContentLoaded', () => {
    if (festive) {
      // The unedited portraits remain the fallback outside the campaign or if an image fails.
      document.querySelectorAll('img[data-holiday]').forEach(photo => {
        const art = new Image();
        art.onload = () => {
          photo.src = art.src;
          photo.width = art.naturalWidth;
          photo.height = art.naturalHeight;
          photo.alt = photo.dataset.holidayAlt;
          photo.classList.add('holiday-portrait');
          const caption = photo.parentElement.querySelector('figcaption');
          if (caption && photo.dataset.holidayCaption) {
            caption.textContent = photo.dataset.holidayCaption;
          }
        };
        art.src = photo.dataset.holiday;
      });
      document.querySelectorAll('[data-greeting]').forEach(node => {
        node.textContent = now < jan1 ? 'С наступающим 2027 годом!' : 'С Новым 2027 годом!';
      });
      document.querySelectorAll('[data-new-year-banner]').forEach(node => { node.hidden = false; });
    }
    if (now >= Date.UTC(2026, 10, 30, 21) && now < Date.UTC(2027, 11, 31, 21)) {
      document.querySelectorAll('[data-plan-year]').forEach(node => { node.textContent = '2027 год'; });
      const annual = document.querySelector('[data-annual]');
      if (annual) {
        annual.dataset.format = 'Годовое PR-сопровождение на 2027 год';
        annual.dataset.title = 'Обсудим план на 2027 год';
      }
    }

    const calendar = document.querySelector('.calendar');
    if (!calendar) return;
    const buttons = calendar.querySelectorAll('button[data-months]');
    function showPeriod(active) {
      buttons.forEach(button => {
        const selected = button === active;
        button.setAttribute('aria-pressed', String(selected));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
      });
      const { months, amount, unit } = active.dataset;
      calendar.querySelector('.progress').setAttribute('stroke-dasharray', months + ' 12');
      calendar.querySelector('.pointer').style.transform = 'rotate(' + Number(months) * 30 + 'deg)';
      calendar.querySelector('.dial b').textContent = amount;
      calendar.querySelector('.dial span').textContent = unit;
    }
    buttons.forEach(button => button.addEventListener('click', () => showPeriod(button)));
    showPeriod(calendar.querySelector('[aria-pressed="true"]'));
    calendar.classList.add('interactive');
  });
})();

// The cord belongs to the masthead. Snow is decorative and never receives clicks.
(() => {
  if (!document.documentElement.classList.contains('festive')) return;
  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.site-header, .book-top');
    const lights = document.createElement('div');
    lights.className = 'winter-lights';
    lights.setAttribute('aria-hidden', 'true');
    const wire = '<svg viewBox="0 0 260 32" preserveAspectRatio="none"><path d="M0 0 Q130 41 260 0" fill="none" stroke="#987844" stroke-width="1.05"/></svg>';
    for (let k = 0; k < 8; k++) {
      const swag = document.createElement('div');
      swag.innerHTML = wire;
      for (let i = 0; i < 11; i++) {
        const bulb = document.createElement('i');
        const x = (i + 0.5) / 11;
        bulb.style.left = (100 * x) + '%';
        bulb.style.top = (256.25 * x * (1 - x)) + '%';
        bulb.style.animationDelay = (-0.31 * (i * 3 + k * 2)) + 's';
        swag.append(bulb);
      }
      lights.append(swag);
    }
    (header || document.body).append(lights);

    const snow = document.createElement('div');
    snow.className = 'winter-snow';
    snow.setAttribute('aria-hidden', 'true');
    const crystal = '<svg viewBox="0 0 32 32" stroke="currentColor" stroke-linecap="round" stroke-width="1.45" fill="none">' +
      [0,60,120,180,240,300].map(deg =>
        '<path transform="rotate(' + deg + ' 16 16)" d="M16 16V1m-4 4 4 4 4-4m-7 6 3 3 3-3"/>'
      ).join('') + '</svg>';
    for (let i = 0; i < 48; i++) {
      const flake = document.createElement('i');
      const detailed = i % 3 === 0;
      if (detailed) flake.innerHTML = crystal;
      let pos = (i * 61.803 + 1.5) % 100;
      if (detailed && i % 9 !== 0) pos = i % 2 ? 94 + pos * .05 : 1 + pos * .05;
      const edge = pos < 16 || pos > 84;
      flake.style.left = pos + '%';
      flake.style.width = (detailed ? (edge ? 15 : 10) + i % 7 : 2 + i % 4) + 'px';
      flake.style.opacity = detailed ? (edge ? '.72' : '.34') : String(.26 + (i % 5) * .09);
      flake.style.animationDuration = (13 + (i * 7) % 15) + 's';
      flake.style.animationDelay = (-1 - (i * 3.71) % 27) + 's';
      flake.style.setProperty('--sway', (i % 2 ? -1 : 1) * (12 + i % 33) + 'px');
      snow.append(flake);
    }
    const switcher = document.createElement('button');
    switcher.type = 'button';
    switcher.className = 'winter-control';
    switcher.innerHTML = crystal + '<span></span>';
    switcher.setAttribute('aria-label', 'Снег и мерцание гирлянды');
    document.body.append(snow);
    const portrait = document.querySelector('.calling-card .portrait');
    const toggle = header?.querySelector('[data-menu-toggle]');
    if (toggle) toggle.before(switcher);
    else (header || portrait || document.body).append(switcher);
    for (const svg of switcher.querySelectorAll('svg')) svg.setAttribute('aria-hidden', 'true');
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let preference;
    try { preference = localStorage.getItem('lm-holiday-motion-2027'); } catch {}
    function render(enabled) {
      const frozen = document.documentElement.classList.contains('effects-off');
      const on = enabled && !frozen;
      document.documentElement.classList.toggle('winter-running', on);
      switcher.setAttribute('aria-pressed', String(on));
      switcher.title = on ? 'Выключить снег и мерцание' : 'Включить снег и мерцание';
      switcher.querySelector('span').textContent = 'Снег';
      switcher.hidden = frozen && !!document.querySelector('[data-motion-toggle]');
    }
    const initial = () => render(preference !== 'off' && !media.matches);
    initial();
    media.addEventListener?.('change', initial);
    switcher.addEventListener('click', () => {
      const enabled = switcher.getAttribute('aria-pressed') !== 'true';
      preference = enabled ? 'on' : 'off';
      try { localStorage.setItem('lm-holiday-motion-2027', preference); } catch {}
      render(enabled);
    });
    document.querySelector('[data-motion-toggle]')?.addEventListener('click', initial);
  });
})();

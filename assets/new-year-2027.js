// Season boundaries are midnight in Moscow (UTC+3). The normal cover requires no JS.
(() => {
  const now = Date.now();
  const jan1 = Date.UTC(2026, 11, 31, 21);
  const festive = now >= Date.UTC(2026, 10, 30, 21) && now < Date.UTC(2027, 0, 14, 21);
  if (festive) document.documentElement.classList.add('festive');

  document.addEventListener('DOMContentLoaded', () => {
    if (festive) {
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

// Synthesized on demand: no sound is loaded or started on page entry.
(() => {
  if (!document.documentElement.classList.contains('festive')) return;
  document.addEventListener('DOMContentLoaded', () => {
    const card = document.getElementById('postcard');
    const open = document.querySelector('.bauble');
    if (!open || !card || typeof card.showModal !== 'function') return;
    open.hidden = false;
    open.addEventListener('click', () => card.showModal());
    card.querySelector('.post-close').addEventListener('click', () => card.close());
    card.addEventListener('click', event => {
      if (event.target !== card) return;
      const box = card.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) card.close();
    });
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;
    const player = card.querySelector('.jingle');
    let active, timer;
    function stop() {
      clearTimeout(timer);
      const audio = active;
      active = null;
      if (audio && audio.state !== 'closed') audio.close().catch(() => {});
      player.firstElementChild.textContent = '▶';
      player.lastElementChild.textContent = 'Включить мелодию';
    }
    player.hidden = false;
    card.addEventListener('close', stop);
    player.addEventListener('click', async () => {
      if (active) { stop(); return; }
      try {
        const audio = new AudioEngine();
        active = audio;
        if (audio.state !== 'running') await audio.resume();
        if (active !== audio || !card.open) return;
        const start = audio.currentTime + .04;
        const out = audio.createGain();
        out.gain.value = .35;
        out.connect(audio.destination);
        function note(beat, midi, volume, length, bell = false) {
          const t = start + beat * .455;
          const hz = 440 * Math.pow(2, (midi - 69) / 12);
          const partials = bell ? [[1,1],[2,.18],[4.01,.038]] : [[1,1],[2,.1]];
          for (const [ratio, power] of partials) {
            const oscillator = audio.createOscillator(), envelope = audio.createGain();
            oscillator.frequency.value = hz * ratio;
            const end = t + length / Math.sqrt(ratio);
            envelope.gain.setValueAtTime(0,t);
            envelope.gain.linearRampToValueAtTime(volume * power,t + .014);
            envelope.gain.exponentialRampToValueAtTime(.0001,end);
            oscillator.connect(envelope);
            envelope.connect(out);
            oscillator.start(t);
            oscillator.stop(end + .02);
          }
        }
        // A short original swing cadence for bass, warm keys and celesta.
        const chords = [[41,57,60,64,67],[38,54,60,64,69],[43,58,62,65,69],[36,58,62,64,69],[41,57,62,64,67]];
        chords.forEach(([bass,...keys],i) => {
          const beat = i * 4;
          note(beat,bass,.26,1.25);
          if (i < 4) note(beat + 2,bass + 7,.17,.85);
          keys.forEach((pitch,n) => note(beat + .024*n,pitch,.105,i === 4 ? 2.1 : 1.75));
        });
        [[0,72],[.66,76],[1,79],[2,81],[3.66,79],[4,78],[5,76],[5.66,74],
         [6,72],[7.66,69],[8,70],[8.66,74],[9,77],[10,81],[11.66,79],[12,76],
         [13,74],[13.66,72],[14,67],[15.66,69],[16,77],[16.66,84]]
          .forEach(([beat,pitch]) => note(beat,pitch,.18,beat >= 16 ? 2.25 : 1.3,true));
        player.firstElementChild.textContent = 'Ⅱ';
        player.lastElementChild.textContent = 'Остановить мелодию';
        timer = setTimeout(stop, 10100);
      } catch {
        stop();
        player.hidden = true;
      }
    });
  });
})();

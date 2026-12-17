// The seasonal class is set in the head using Moscow time. No media loads in the off-season.
(() => {
  if (!document.documentElement.classList.contains('festive')) return;
  const card = document.getElementById('postcard');
  const button = document.querySelector('.bauble');
  const relay = document.getElementById('relay');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Only the music buttons can restart playback after an autoplay refusal.
  const track = new Audio();
  track.preload = 'none';
  track.src = '/assets/lm-winter-swing.mp3';
  track.volume = .67;
  const radios = document.querySelectorAll('[data-radio]');
  const pref = 'leontieva-winter-music-2027';
  let muted = false;
  let playing = false;
  try { muted = localStorage.getItem(pref) === 'off'; } catch {}
  function labelRadio(on) {
    playing = on;
    radios.forEach(control => {
      const short = control.classList.contains('radio-toggle');
      const label = on ? 'Приостановить музыку' : 'Включить музыку';
      control.title = label;
      control.setAttribute('aria-label', label);
      control.setAttribute('aria-pressed', String(on));
      control.firstElementChild.textContent = on ? 'Ⅱ' : '▶';
      control.lastElementChild.textContent = on ? 'Пауза' : (short ? 'Музыка' : label);
      control.hidden = false;
    });
  }
  function play() {
    const start = track.play();
    if (start) start.catch(() => labelRadio(false));
  }
  labelRadio(false);
  track.addEventListener('playing', () => labelRadio(true));
  track.addEventListener('pause', () => labelRadio(false));
  track.addEventListener('ended', () => labelRadio(false));
  track.addEventListener('error', () => {
    labelRadio(false);
    radios.forEach(control => {
      control.lastElementChild.textContent = 'Повторить';
      control.title = 'Не удалось загрузить музыку. Повторить';
    });
  });
  radios.forEach(control => control.addEventListener('click', () => {
    muted = playing || !track.paused;
    try { localStorage.setItem(pref, muted ? 'off' : 'on'); } catch {}
    if (muted) track.pause();
    else {
      if (track.error) track.load();
      play();
    }
  }));
  let tried = false;
  function visibility() {
    if (document.hidden) { track.pause(); return; }
    if (!tried && !muted) play();
    tried = true;
  }
  visibility();
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', () => track.pause());
  document.querySelectorAll('a[href="#contact"]').forEach(link =>
    link.addEventListener('click', () => track.pause()));

  if (!button || !card || !relay || typeof card.showModal !== 'function') return;
  const greeting = card.querySelector('.wish-text');
  const copy = card.querySelector('.copy-wish');
  const help = card.querySelector('.copy-help');
  const manual = card.querySelector('.manual-link');
  const next = card.querySelector('.continue-relay');
  const messages = new Map([
    ['new-year', 'Пусть важные слова будут услышаны, а случайные встречи станут началом большого дела.'],
    ['meetings', 'Пусть в новом году за одним столом с вами окажутся люди, с которыми захочется начать большое дело.'],
    ['ideas', 'Пусть в 2027 году у вас хватит смелости сказать «да» той самой идее, о которой вы пока говорите только с близкими.'],
    ['voice', 'Пусть в новом году вас услышат именно те, кому так важно узнать вашу историю.']
  ]);
  let choice = 'new-year';
  const wishes = [...relay.querySelectorAll('[data-wish]')];
  const skip = relay.querySelector('.skip-trip');
  const note = relay.querySelector('.trip-note');
  const car = relay.querySelector('.motor');
  const wheels = car.querySelectorAll('.lmcar-wheel');
  const street = relay.querySelector('.street');
  let frame = 0, active = false;
  const arrival = 'Микрофон у вас · 2027';
  const atRest = note.textContent;
  const postcardUrl = () => {
    const url = new URL('/', location.origin);
    url.searchParams.set('wish', choice);
    return url.href;
  };
  function show(key) {
    choice = messages.has(key) ? key : 'new-year';
    greeting.textContent = messages.get(choice);
    help.textContent = '';
    manual.hidden = true;
    copy.textContent = 'Скопировать ссылку';
    if (!card.open) card.showModal();
  }
  function resetSelection() {
    wishes.forEach(wish => wish.removeAttribute('aria-pressed'));
    relay.classList.remove('on-air');
    note.textContent = atRest;
  }
  function paint(position) {
    const width = street.clientWidth;
    const length = car.offsetWidth;
    const distance = Math.max(0, Math.min(.76 * width - .46 * length, .96 * width - length)) * position;
    const degrees = distance * 360 / (length * Math.PI * 70 / 436 || 1);
    car.style.transform = 'translate3d(' + distance.toFixed(2) + 'px,0,0)';
    wheels.forEach(wheel => { wheel.style.transform = 'rotate(' + degrees.toFixed(2) + 'deg)'; });
  }
  function stopRide() {
    cancelAnimationFrame(frame);
    active = false;
    relay.classList.remove('in-transit');
    skip.firstChild.textContent = 'Открыть сразу ';
  }
  function finish() {
    stopRide();
    paint(1);
    note.textContent = arrival;
    relay.classList.add('on-air');
    show(choice);
  }
  function depart(key) {
    if (active) stopRide();
    resetSelection();
    choice = key;
    active = true;
    const selected = wishes.find(wish => wish.dataset.wish === choice);
    selected?.setAttribute('aria-pressed', 'true');
    if (reduced.matches) { finish(); return; }
    const bounds = relay.querySelector('.broadcast').getBoundingClientRect();
    if (bounds.bottom > innerHeight || bounds.top < 70) {
      street.scrollIntoView({block:'center', behavior:'smooth'});
    }
    relay.classList.add('in-transit');
    note.textContent = 'Едем в студию…';
    skip.firstChild.textContent = 'Пропустить поездку ';
    paint(0);
    let start;
    // Acceleration and braking use the same physical distance as the rotating wheels.
    function advance(now) {
      if (!active) return;
      if (start === undefined) start = now;
      const t = Math.min(1, (now - start) / 3600);
      const progress = t * t * (3 - 2 * t);
      paint(progress);
      if (t >= 1) finish();
      else frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  }
  button.hidden = false;
  relay.hidden = false;
  button.addEventListener('click', () => { stopRide(); show('new-year'); });
  card.querySelector('.post-close').addEventListener('click', () => card.close());
  card.addEventListener('click', event => {
    if (event.target !== card) return;
    const bounds = card.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) card.close();
  });
  copy.addEventListener('click', async () => {
    const url = postcardUrl();
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent = 'Ссылка скопирована';
      help.textContent = 'Вставьте ссылку в сообщение близким или коллегам.';
    } catch {
      manual.value = url;
      manual.hidden = false;
      manual.focus();
      manual.select();
      help.textContent = 'Скопируйте выделенную ссылку на открытку.';
    }
  });
  const relayTitle = document.getElementById('relay-title');
  next.addEventListener('click', () => {
    card.close();
    resetSelection();
    paint(0);
    const here = new URL(location.href);
    here.searchParams.delete('wish');
    here.hash = 'relay';
    history.replaceState(null, '', here);
    relayTitle.focus({preventScroll:true});
    relay.scrollIntoView({block:'start',behavior:reduced.matches ? 'instant' : 'smooth'});
  });
  wishes.forEach(wish => wish.addEventListener('click', () => depart(wish.dataset.wish)));
  car.addEventListener('click', () => { if (!active) depart('meetings'); });
  skip.addEventListener('click', () => { if (active) finish(); else show(choice); });
  window.addEventListener('resize', () => { if (relay.classList.contains('on-air')) paint(1); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) { stopRide(); resetSelection(); paint(0); }
  });
  // Avoid opening a card over a form or after a visitor navigates away from the scene.
  document.addEventListener('click', event => {
    if (active && !relay.contains(event.target)) { stopRide(); resetSelection(); paint(0); }
  }, true);
  window.addEventListener('scroll', () => {
    if (!active) return;
    const bounds = relay.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > innerHeight) { stopRide(); resetSelection(); paint(0); }
  }, {passive:true});
  const received = new URLSearchParams(location.search).get('wish');
  if (messages.has(received)) show(received);
})();

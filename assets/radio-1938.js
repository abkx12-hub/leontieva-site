// Shared cards stay available by direct link after the seasonal decorations disappear.
(() => {
  const season = document.documentElement.classList.contains('festive');
  const received = new URLSearchParams(location.search).get('wish');
  if (!season && !['new-year', 'meetings', 'ideas', 'voice', 'support', 'intro', 'inspiration'].includes(received)) return;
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
      control.hidden = !season && short;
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
  if (season) visibility();
  else tried = true;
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
  const actions = card.querySelector('.greeting-actions');
  const options = card.querySelector('.relay-options');
  const share = card.querySelector('.share-wish');
  const emailWish = card.querySelector('.email-wish');
  const canShare = typeof navigator.share === 'function';
  const signature = card.querySelector('.card-signature');
  const sender = card.querySelector('.sender');
  const label = card.querySelector('.relay-again');
  const subject = 'С Новым 2027 годом!';
  const draftUrl = (to, title, text) =>
    'mailto:' + to + '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text);
  const messages = new Map([
    ['support', 'Спасибо, что в нужный момент вы были рядом. Пусть в новом году у вас будет много поводов позвонить близким с хорошими новостями.'],
    ['intro', 'Спасибо, что познакомили меня с замечательным человеком. Пусть и вас в новом году ждёт встреча, которая многое изменит к лучшему.'],
    ['inspiration', 'Спасибо за идею, которая до сих пор не выходит у меня из головы. Пусть в новом году сбудется и ваша самая смелая задумка!'],
    ['new-year', 'В новом году желаю вам встретить людей, с которыми хочется говорить часами и начинать большие дела. Пусть одна из таких встреч случится уже в январе!'],
    ['meetings', 'Пусть в новом году за одним столом с вами окажутся люди, с которыми захочется начать большое дело.'],
    ['ideas', 'Пусть в 2027 году у вас хватит смелости сказать «да» той самой идее, о которой вы пока говорите только с близкими.'],
    ['voice', 'Пусть в новом году вас услышат именно те, кому так важно узнать вашу историю.']
  ]);
  let choice = 'new-year';
  let voice;
  // No URL configured, no import, no audio request, no extra controls.
  function updateVoice(personal) {
    if (personal && card.dataset.elenaVoice && !voice) {
      voice = import('./postcard-voice.js?v=1')
        .then(module => module.prepareVoice({ card, signature, track, radios, isMuted: () => muted, play }))
        .catch(() => { voice = null; });
    }
    voice?.then(refresh => refresh?.());
  }
  const wishes = [...relay.querySelectorAll('[data-wish]')];
  const sample = relay.querySelector('.wish-sample');
  const launch = relay.querySelector('.open-wish');
  const instruction = card.querySelector('.relay-instruction');
  let selectedKey = wishes[0].dataset.wish;
  function selectWish(key) {
    selectedKey = key;
    wishes.forEach(wish => wish.setAttribute('aria-pressed', String(wish.dataset.wish === key)));
    sample.textContent = '«' + messages.get(key) + '»';
  }
  selectWish(selectedKey);
  const skip = relay.querySelector('.skip-trip');
  const note = relay.querySelector('.trip-note');
  const car = relay.querySelector('.motor');
  const wheels = car.querySelectorAll('.lmcar-wheel');
  const street = relay.querySelector('.street');
  let frame = 0, active = false;
  const arrival = 'Открытка готова';
  const atRest = note.textContent;
  const postcardUrl = () => {
    const url = new URL('/', location.origin);
    url.searchParams.set('wish', choice);
    return url.href;
  };
  function show(key, incoming = false) {
    choice = messages.has(key) ? key : 'new-year';
    greeting.textContent = messages.get(choice);
    help.textContent = '';
    manual.hidden = true;
    copy.textContent = 'Скопировать ссылку';
    const personal = choice === 'new-year' || (Boolean(card.dataset.elenaVoice) && ['meetings', 'ideas', 'voice'].includes(choice));
    signature.hidden = !personal;
    updateVoice(personal);
    sender.textContent = incoming && !personal ? 'Вам прислали открытку' : 'LEONTIEVA MEDIA';
    label.textContent = incoming || personal ? 'Создать свою открытку' : 'Выбрать другой текст';
    instruction.hidden = !season || (!incoming && personal);
    instruction.textContent = incoming
      ? 'Продолжите эстафету. Выберите, кому скажете спасибо, и отправьте свою открытку.'
      : canShare ? 'Нажмите «Поделиться» и выберите одного человека.' : 'Скопируйте ссылку и отправьте её в личном сообщении.';
    next.hidden = !season;
    const passOn = incoming && season;
    (passOn ? actions : options).append(next);
    copy.hidden = canShare || passOn;
    share.hidden = !canShare || passOn;
    emailWish.hidden = passOn;
    const invitation = season ? 'Откройте музыкальную открытку. Вы тоже можете сказать спасибо тому, кто помог вам в этом году.' : 'Открыть музыкальную открытку';
    emailWish.href = draftUrl('', subject, [subject, greeting.textContent, invitation, postcardUrl()].join('\n\n'));
    if (!card.open) card.showModal();
    card.scrollTop = 0;
  }
  function resetSelection() {
    selectWish(selectedKey);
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
    launch.disabled = false;
    launch.innerHTML = 'Открыть и поделиться <span aria-hidden="true">→</span>';
    relay.classList.remove('in-transit');
    skip.firstChild.textContent = 'Открытка от Елены ';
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
    launch.textContent = 'Открываем…';
    launch.disabled = true;
    if (reduced.matches || document.documentElement.classList.contains('effects-off')) { finish(); return; }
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
      const t = Math.min(1, (now - start) / 1650);
      const progress = t * t * (3 - 2 * t);
      paint(progress);
      if (t >= 1) finish();
      else frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  }
  button.hidden = !season;
  relay.hidden = !season;
  const anchor = document.querySelector('.holiday-anchor');
  if (anchor) anchor.hidden = !season;
  button.addEventListener('click', () => { stopRide(); show('new-year'); });
  card.querySelector('.post-close').addEventListener('click', () => card.close());
  card.addEventListener('click', event => {
    if (event.target !== card) return;
    const bounds = card.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) card.close();
  });
  share.addEventListener('click', async () => {
    try {
      await navigator.share({ title: subject, text: subject + ' Музыкальная открытка для вас', url: postcardUrl() });
    } catch (error) {
      if (error.name === 'AbortError') return;
      share.hidden = true;
      copy.hidden = false;
      instruction.hidden = true;
      help.textContent = 'Скопируйте ссылку и вставьте её в сообщение.';
      copy.focus();
    }
  });
  copy.addEventListener('click', async () => {
    const url = postcardUrl();
    instruction.hidden = true;
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent = 'Ссылка скопирована';
      help.textContent = 'Вставьте ссылку в сообщение тому, кого хотите поздравить.';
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
  wishes.forEach(wish => wish.addEventListener('click', () => {
    if (active) stopRide();
    relay.classList.remove('on-air');
    note.textContent = atRest;
    paint(0);
    selectWish(wish.dataset.wish);
  }));
  launch.addEventListener('click', () => depart(selectedKey));
  car.addEventListener('click', () => { if (!active) depart(selectedKey); });
  skip.addEventListener('click', () => { if (active) finish(); else show('new-year'); });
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
  // One optional reply address, kept in the page only. No form submission to the server.
  const request = relay.querySelector('.wish-request');
  const address = request.querySelector('input');
  const preview = request.querySelector('.wish-request-preview');
  const letter = preview.querySelector('.wish-letter');
  const openRequest = preview.querySelector('.open-request');
  const copyStatus = preview.querySelector('.request-status');
  const recipient = 'pr@leontieva-media.ru';
  function resetRequest() {
    preview.hidden = true;
    letter.textContent = '';
    copyStatus.textContent = '';
    openRequest.removeAttribute('href');
  }
  address.addEventListener('input', resetRequest);
  request.addEventListener('submit', event => {
    event.preventDefault();
    if (!request.reportValidity()) return;
    const message = 'Елена, здравствуйте! Пришлите, пожалуйста, новогоднюю открытку на адрес ' + address.value.trim() + '. Спасибо!';
    letter.textContent = message;
    openRequest.href = draftUrl(recipient, 'Новогодняя открытка от Елены', message);
    preview.hidden = false;
    openRequest.focus({ preventScroll: true });
    preview.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
  });
  preview.querySelector('.copy-request').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(letter.textContent);
      copyStatus.textContent = 'Текст скопирован. Отправьте его на ' + recipient;
    } catch {
      copyStatus.textContent = 'Выделите текст и отправьте его на ' + recipient;
    }
  });
  if (messages.has(received)) show(received, true);
})();

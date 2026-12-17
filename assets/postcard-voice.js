// Same-origin, user-supplied greeting. Validate the recording before showing a button.
export async function prepareVoice({ card, signature, track, radios, isMuted, play }) {
  const url = card.dataset.elenaVoice;
  const Mixer = window.AudioContext || window.webkitAudioContext;
  const Decoder = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Mixer || !Decoder || !/^\/assets\/[a-z0-9_-]+\.(?:mp3|m4a)$/i.test(url)) return;

  const response = await fetch(url, { credentials: 'omit', redirect: 'error' });
  if (!response.ok) return;
  const bytes = await response.arrayBuffer();
  if (!bytes.byteLength) return;
  const decoder = new Decoder(1, 1, 44100);
  const clip = await new Promise((resolve, reject) => decoder.decodeAudioData(bytes, resolve, reject));
  if (!Number.isFinite(clip.duration) || clip.duration <= 0) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'listen-elena';
  button.hidden = true;
  button.innerHTML = '<span aria-hidden="true"></span><span></span>';
  signature.after(button);

  let context;
  let musicGain;
  let active;
  let offset = 0;
  const initial = 'Послушать Елену';
  function label(text) {
    button.setAttribute('aria-pressed', String(!!active));
    button.firstElementChild.textContent = active ? 'Ⅱ' : '▶';
    button.lastElementChild.textContent = text;
  }

  // Safari may ignore media.volume. Route the existing jazz element through one gain
  // node for its whole lifetime. Never create another music element or reattach it.
  function connect() {
    if (context) return;
    const ctx = new Mixer();
    try {
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      ctx.createMediaElementSource(track).connect(gain);
      context = ctx;
      musicGain = gain.gain;
      ctx.addEventListener('statechange', () => {
        if (active && (ctx.state === 'interrupted' || ctx.state === 'suspended')) stop('pause');
      });
    } catch (error) {
      ctx.close().catch(() => {});
      throw error;
    }
  }

  function stop(reason) {
    const run = active;
    active = null;
    offset = 0;
    if (run) {
      run.node.onended = null;
      if (reason === 'pause') {
        offset = run.offset + Math.max(0, context.currentTime - run.started);
        if (offset >= clip.duration) offset = 0;
      }
      if (reason !== 'ended') {
        try { run.node.stop(); } catch {}
      }
      run.node.disconnect();
      track.loop = run.loop;
      if (run.borrowed && !run.userControlled) {
        track.pause();
        try { track.currentTime = run.position; } catch {}
      }
      musicGain.cancelScheduledValues(context.currentTime);
      musicGain.setTargetAtTime(1, context.currentTime, .07);
    }
    label(offset ? 'Продолжить поздравление' :
      reason === 'ended' ? 'Послушать ещё раз' :
      reason === 'failed' ? 'Повторить воспроизведение' : initial);
  }

  function start() {
    if (!card.open || signature.hidden || document.hidden) return;
    try {
      connect();
      const node = context.createBufferSource();
      node.buffer = clip;
      node.connect(context.destination);
      const run = {
        node, offset, started: context.currentTime, loop: track.loop,
        borrowed: track.paused && !isMuted(), position: track.currentTime, userControlled: false
      };
      active = run;
      // No await between the gesture and the calls to resume(), start() and play().
      context.resume().catch(() => { if (active === run) stop('failed'); });
      musicGain.cancelScheduledValues(context.currentTime);
      musicGain.setTargetAtTime(.14, context.currentTime, .012);
      track.loop = true;
      node.onended = () => { if (active === run) stop('ended'); };
      node.start(0, offset);
      if (run.borrowed) play();
      label('Пауза в поздравлении');
    } catch {
      stop('failed');
    }
  }

  button.addEventListener('click', () => active ? stop('pause') : start());
  // The normal radio controls always take precedence over our temporary music bed.
  radios.forEach(radio => radio.addEventListener('click', () => {
    if (active) active.userControlled = true;
    if (context && context.state !== 'running') context.resume().catch(() => {});
  }, true));
  function reset() { stop('reset'); }
  card.addEventListener('close', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  window.addEventListener('pagehide', reset);
  return function refresh() {
    reset();
    button.hidden = signature.hidden;
  };
}

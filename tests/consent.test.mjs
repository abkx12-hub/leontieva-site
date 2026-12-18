import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';

const code = await readFile(new URL('../assets/tracking.js', import.meta.url), 'utf8');
const key = 'lm:metrika:115197912:v1';
const origin = 'https://leontieva.media';
const id = 115197912;
const paths = ['/', '/card/', '/interview/', '/strategy/', '/support/', '/practice/editorial-case/'];

// No network. Simulate delayed loading, a blocked storage area and cross-tab changes.
function visit(path = '/', { choice, disabled, framed, host = origin } = {}) {
  const calls = [], requests = [], listeners = {}, areas = [];
  const settings = new Map([[key, choice]]);
  const buttons = ['on', 'off'].map(value => ({
    value, addEventListener(type, fn) { this[type] = fn; }
  }));
  const controls = { details: {}, span: {}, summary: { focus() {} } };
  const area = {
    querySelector: tag => controls[tag],
    querySelectorAll: tag => tag === 'button' ? buttons : []
  };
  const document = {
    title: 'secret-title', referrer: 'https://example.org/?secret-ref',
    getElementById: id => areas.find(item => item.id === id),
    head: { append: element => requests.push(element) },
    body: { append: element => areas.push(element) },
    createElement: tag => tag === 'div' ? area : { remove() {} }
  };
  const storage = {
    getItem: name => settings.get(name),
    setItem: (name, value) => settings.set(name, value),
    removeItem: name => settings.delete(name)
  };
  const context = {
    document, location: new URL(host + path),
    get localStorage() { if (disabled) throw Error('blocked'); return storage; },
    addEventListener(type, fn) { listeners[type] = fn; }
  };
  context.window = context;
  context.top = framed ? {} : context;
  function boot() { vm.runInNewContext(code, context); }
  boot();
  return {
    requests, calls, areas, settings, listeners, controls, storage, boot,
    allow: () => buttons[0].click(), refuse: () => buttons[1].click(),
    load() {
      assert.equal(context.ym.a, undefined, 'No analytics calls should be queued before load');
      context.ym = (...args) => calls.push(JSON.parse(JSON.stringify(args)));
      requests[0].onload();
    }
  };
}

test('No consent or refusal: no script or external calls, controls remain reachable', () => {
  for (const path of [...paths, '/?wish=new-year', '/#relay']) {
    for (const choice of [undefined, 'broken', 'off']) {
      const v = visit(path, { choice });
      assert.equal(v.controls.details.open, choice !== 'off');
      assert.match(v.areas[0].innerHTML, /Разрешить[\s\S]+Отказаться/);
      v.refuse();
      assert.equal(v.settings.get(key), 'off');
      assert.equal(v.controls.details.open, false);
      assert.equal(v.requests.length, 0);
    }
  }
});

test('One accepted view per canonical page, no visitor data, title, referrer or goals', () => {
  for (const path of paths) {
    const v = visit(path + 'index.html?utm_source=secret&wish=new-year#relay');
    v.allow();
    v.boot();
    assert.equal(v.areas.length, 1);
    assert.equal(v.requests.length, 1);
    assert.equal(v.requests[0].src, 'https://mc.yandex.ru/metrika/tag.js?id=' + id);
    assert.equal(v.requests[0].referrerPolicy, 'no-referrer');
    v.load();
    v.allow();
    v.listeners.pageshow({ persisted: true });
    assert.deepEqual(v.calls, [
      [id, 'init', {
        defer: true, url: origin + path, referrer: '', sendTitle: false,
        clickmap: false, trackLinks: false, trackHash: false, accurateTrackBounce: false,
        webvisor: false, childIframe: false, ecommerce: false, disableYtm: true
      }],
      [id, 'hit', origin + path, { referer: '', title: '' }]
    ]);
    v.refuse();
    assert.deepEqual(v.calls.at(-1), [id, 'destruct']);
    assert.equal(v.settings.get(key), 'off');
  }
});

test('Revoking before load prevents init, changing preference remains possible', () => {
  const v = visit('/card/', { choice: 'on' });
  v.refuse();
  v.load();
  assert.deepEqual(v.calls, []);
  v.allow();
  assert.equal(v.calls.length, 2);
  assert.equal(v.requests.length, 1);
});

test('Foreign hosts, embedded documents and unknown paths never load the counter', () => {
  for (const v of [
    visit('/', { host: origin + '.example.org', choice: 'on' }),
    visit('/', { host: 'http://leontieva.media', choice: 'on' }),
    visit('/', { framed: true, choice: 'on' }),
    visit('/personal/', { choice: 'on' })
  ]) {
    assert.equal(v.areas.length, 0);
    assert.equal(v.requests.length, 0);
  }
});

test('Unavailable storage always fails closed, including a failed withdrawal write', () => {
  const v = visit('/', { choice: 'on', disabled: true });
  v.allow();
  v.refuse();
  assert.equal(v.requests.length, 0);
  assert.match(v.controls.span.textContent, /отключена/);
  const w = visit('/', { choice: 'on' });
  w.load();
  w.storage.setItem = () => { throw Error('quota'); };
  w.refuse();
  assert.equal(w.settings.has(key), false);
  assert.deepEqual(w.calls.at(-1), [id, 'destruct']);
});

test('Another tab revoking consent or clearing storage stops the counter', () => {
  for (const changed of [key, null]) {
    const v = visit('/', { choice: 'on' });
    v.load();
    v.settings.clear();
    v.listeners.storage({ key: changed });
    assert.deepEqual(v.calls.at(-1), [id, 'destruct']);
  }
});

test('Each public page has exactly one local opt-in loader and no static tracking pixel', async () => {
  for (const path of paths) {
    const html = await readFile(new URL('..' + path + 'index.html', import.meta.url), 'utf8');
    assert.equal((html.match(/<script defer src="\/assets\/tracking\.js/g) || []).length, 1);
    assert.doesNotMatch(html, /mc\.yandex\.(ru|com)|metrika\/tag\.js/);
    if (html.includes('data-lead-form')) assert.match(html, /Как хранятся заявки/);
  }
});

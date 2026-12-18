import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

async function render(url = "http://localhost/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(url, {
      headers: { accept: "text/html", host: new URL(url).host },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("preserves the legacy vinext landing page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>LEONTIEVA — продюсерский центр управляемой публичной траектории<\/title>/i);
  assert.match(html, /Публичная траектория/);
  assert.match(html, /GR и общественные проекты/);
  assert.match(html, /Ключевые решения — лично у Елены/);
  assert.match(html, /Мы не выдаём список советов\. Мы ведём по маршруту/);
  assert.match(html, /Одна цель — один контур работы/);
  assert.match(html, /Три понятных/);
  assert.match(html, /Стратегическое решение для собственника/);
  assert.match(html, /Мы подходим друг другу, если/);
  assert.match(html, /Подготовить письмо/);
  assert.match(html, /elena-hero-v4\.jpg/);
  assert.match(html, /elena-production-v4\.jpg/);
  assert.match(html, /pr@leontieva-media\.ru/);
  assert.doesNotMatch(html, /Павел|STULER|Борисыч/i);
  assert.doesNotMatch(html, /hello@leontieva\.media/);
  assert.doesNotMatch(html, /Черновая версия|Your site is taking shape|codex-preview/i);
});

test("includes the required brand assets", async () => {
  await Promise.all([
    access(new URL("../public/lm-icon.jpg", import.meta.url)),
    access(new URL("../public/lm-brand-panel.png", import.meta.url)),
    access(new URL("../public/process-example.png", import.meta.url)),
    access(new URL("../public/process-flow-client-v2.png", import.meta.url)),
    access(new URL("../public/elena-hero-v4.jpg", import.meta.url)),
    access(new URL("../public/elena-production-v4.jpg", import.meta.url)),
    access(new URL("../public/elena-about-v3.jpg", import.meta.url)),
    access(new URL("../public/elena-editorial-v3.jpg", import.meta.url)),
    access(new URL("../public/leontieva-og-v1.png", import.meta.url)),
  ]);
});

const formURL = "https://forms.yandex.ru/u/6b25859aaeb35298edeabfe1";
const channels = ["https://t.me/leontevalena", "mailto:pr@leontieva-media.ru", "tel:+79689103319"];

test("publishes the current offers and a usable form link on all four static pages", async () => {
  for (const [path, offer] of [
    ["", /Публичность компаний и первых лиц/],
    ["interview/", /опубликованное интервью и ссылка/],
    ["strategy/", /Публичность в неопределённости/],
    ["support/", /Основной заказ и дополнительные услуги/],
  ]) {
    const html = await readFile(new URL("../" + path + "index.html", import.meta.url), "utf8");
    assert.match(html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " "), offer);
    assert.match(html, /<script\b[^>]*src="\/site\.js\b/);
    assert.match(html, /<script\b[^>]*src="\/lead-form\.js\b/);
    const contact = html.match(/<section\b[^>]*id="contact"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
    const anchor = contact.match(/<a\b[^>]*\bdata-lead-form\b[^>]*>/g) ?? [];
    assert.equal(anchor.length, 1, path);
    const fallback = new URL(anchor[0].match(/href="([^"]+)"/)[1]);
    assert.equal(fallback.origin + fallback.pathname, formURL);
    const topic = anchor[0].match(/data-topic="([^"]+)"/)[1];
    assert.ok(fallback.searchParams.get("lm_source")?.includes(topic));
    assert.doesNotMatch(contact, /<form\b|Подготовить письмо/);
    for (const href of channels) assert.ok(contact.includes('href="' + href + '"'));
  }
});

async function visit(query) {
  const script = await readFile(new URL("../lead-form.js", import.meta.url), "utf8");
  const events = [];
  const anchor = href => ({
    href, dataset: {}, getAttribute(name) { return this[name]; },
    addEventListener(type, fn) { this[type] = fn; },
  });
  const link = anchor(formURL + "?lm_source=fallback"), icons = channels.map(anchor);
  link.dataset.topic = "Обсудить проект";
  const navigation = ["/interview/", "/strategy/#team", "/?source=card", "/assets/info.pdf", "https://leontev.pro/"]
    .map(path => anchor(new URL(path, "https://leontieva.media/").href));
  const location = new URL("https://leontieva.media/?" + query);
  vm.runInNewContext(script, {
    URL, URLSearchParams,
    CustomEvent: class { constructor(type, { detail }) { this.type = type; this.detail = detail; } },
    document: {
      querySelectorAll: selector => selector === ".contact-channels a[href]" ? icons : selector.startsWith('a[href^="/"]') ? navigation : [],
      querySelector: selector => selector === "[data-lead-form]" ? link : null,
    },
    window: { location, dispatchEvent: event => events.push(event) },
  });
  return { link, icons, events, navigation };
}

test("passes only campaign, page and topic to the application form", async () => {
  const { link } = await visit("source=test&token=secret&utm_medium=bad%0Avalue");
  const url = new URL(link.href);
  assert.equal(url.origin + url.pathname, formURL);
  assert.deepEqual([...url.searchParams], [["lm_source", "source=test · Главная · Обсудить проект"]]);
  const topic = new URL(link.requestURL("Участие на ТВ"));
  assert.equal(topic.searchParams.get("lm_source"), "source=test · Главная · Участие на ТВ");
  const campaign = await visit("utm_source=press&utm_medium=print&utm_campaign=expo");
  assert.match(new URL(campaign.link.href).searchParams.get("lm_source"), /press.*print.*expo/);
});

test("new tabs inherit only allowed tags on internal pages, preserving anchors and explicit sources", async () => {
  const { navigation } = await visit("source=expo&utm_medium=qr&token=private");
  const targets = navigation.map(a => new URL(a.href));
  assert.equal(targets[0].search, "?source=expo&utm_medium=qr");
  assert.equal(targets[1].search, targets[0].search);
  assert.equal(targets[1].hash, "#team");
  assert.equal(targets[2].search, "?source=card&utm_medium=qr");
  assert.equal(targets[3].search, "");
  assert.equal(targets[4].search, "");
});

test("clicks on Telegram, email and phone are intents, never received messages", async () => {
  const { icons, events } = await visit("source=test");
  assert.equal(events.length, 0);
  assert.match(new URL(icons[1].href).searchParams.get("body"), /Источник: source=test/);
  for (const icon of icons) icon.click();
  assert.deepEqual(events.map(e => e.detail.type), ["telegram_click", "email_link", "phone_click"]);
  for (const event of events) {
    assert.equal(event.type, "leontieva:contact-intent");
    assert.equal(event.detail.source, "source=test");
    assert.equal(event.detail.received, false);
  }
});

test("serves the active apex domain without redirecting it", async () => {
  const response = await render("https://leontieva.media/");
  assert.equal(response.status, 200);
});

test("redirects www and reserve domains to leontieva.media", async () => {
  const wwwResponse = await render("https://www.leontieva.media/");
  assert.equal(wwwResponse.status, 307);
  assert.equal(wwwResponse.headers.get("location"), "https://leontieva.media/");

  const response = await render("https://leontievamedia.ru/");
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "https://leontieva.media/");
});

test("discovery includes only canonical, indexable pages and the exhibition route", async () => {
  const read = p => readFile(new URL("../" + p, import.meta.url), "utf8");
  const map = await read("sitemap.xml");
  const urls = Array.from(map.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
  assert.equal(new Set(urls).size, urls.length);
  assert.equal(urls.length, 5);
  for (const path of ["", "interview/", "strategy/", "support/", "practice/editorial-case/", "card/"]) {
    const html = await read(path + "index.html");
    const url = "https://leontieva.media/" + path;
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.equal(urls.includes(url), !html.includes("noindex"));
  }
  assert.ok((await read("robots.txt")).includes("Sitemap: https://leontieva.media/sitemap.xml"));
  assert.ok((await read("index.html")).includes('href="/interview/#expo"'));
  const interview = await read("interview/index.html");
  assert.ok(interview.includes('id="expo"'));
  assert.ok(interview.includes('data-format="Интервью перед выставкой"'));
});

test("narrow screens open full-width forms with the correct topic and leave contact links intact", async () => {
  const script = await readFile(new URL("../site.js", import.meta.url), "utf8");
  const handlers = [];
  const link = (format = "") => ({ dataset: { format }, href: "#contact",
    addEventListener(type, fn) { if(type === "click") handlers.push(fn); }
  });
  const topic = "Интервью перед выставкой";
  const expo = link(topic), general = link(), form = link();
  form.requestURL = title => new URL("https://forms.yandex.ru/u/123?lm_source=" + encodeURIComponent("source=card · " + title));
  form.href = form.requestURL("Обсудить проект").href;
  const buildURL = form.requestURL;
  delete form.requestURL;
  const stub = { classList:{remove(){}}, setAttribute(){}, addEventListener(type,fn){if(type==='DOMContentLoaded') this.ready=fn}, append(){}, prepend(){}, before(){},
    cloneNode(){return stub}, querySelector(s){return s === "[data-lead-form]" ? form : stub},
    querySelectorAll(){return [expo,general,form]}, createElement(){return stub} };
  stub.body = stub;
  const narrow = { matches: true, addEventListener(t,fn){this.changed = fn} };
  vm.runInNewContext(script, { document: stub, matchMedia: () => narrow });
  form.requestURL=buildURL;
  stub.ready();
  assert.equal(new URL(expo.href).searchParams.get('lm_source'), "source=card · " + topic);
  assert.equal(expo.referrerPolicy, 'no-referrer');
  assert.equal(general.href, '#contact');
  assert.equal(new URL(form.href).hostname, 'forms.yandex.ru');
  for (const handler of handlers) handler({preventDefault(){assert.fail("Blocked a mobile link")}});
  narrow.matches=false;
  narrow.changed();
  assert.equal(expo.href,'#contact');
});

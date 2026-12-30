const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function runScript(name, context) {
  const script = fs.readFileSync(path.join(__dirname, "../assets/js", name), "utf8");
  vm.runInNewContext(script, context);
}

function element() {
  return {
    children: [],
    events: {},
    addEventListener(name, callback) { this.events[name] = callback; },
    append(...children) { this.children.push(...children); },
    replaceChildren() { this.children = []; },
  };
}

test("theme follows the system until a choice is saved", () => {
  const button = element();
  const root = { dataset: {} };
  const events = {};
  const system = {
    matches: true,
    addEventListener(name, callback) { this.change = callback; },
  };
  const storage = {};
  const document = {
    documentElement: root,
    getElementById: () => button,
    addEventListener(name, callback) { events[name] = callback; },
  };
  runScript("theme.js", {
    document,
    window: { matchMedia: () => system },
    localStorage: {
      getItem: key => storage[key],
      setItem(key, value) { storage[key] = value; },
    },
    console,
  });
  assert.equal(root.dataset.theme, "dark");
  events.DOMContentLoaded();
  system.matches = false;
  system.change();
  assert.equal(root.dataset.theme, "light");
  button.events.click();
  assert.equal(storage.theme, "dark");
  system.change();
  assert.equal(root.dataset.theme, "dark");
  assert.equal(button.textContent, "Light mode");
  root.dataset.theme = "light";
  runScript("theme.js", {
    document,
    window: { matchMedia: () => system },
    localStorage: {
      getItem: key => storage[key],
      setItem(key, value) { storage[key] = value; },
    },
    console,
  });
  assert.equal(root.dataset.theme, "dark");
});

test("search matches all terms and reports empty and failed results", async () => {
  const input = element();
  const status = element();
  const results = element();
  const posts = [
    { title: "Azure API", description: "", content: "Message queues", categories: ["Cloud"], date: "Today", url: "/first/" },
    { title: "Another post", description: "", content: "Azure", categories: null, date: "Yesterday", url: "/second/" },
  ];
  let fail = true;
  const document = {
    currentScript: { dataset: { index: "/search-index.json" } },
    getElementById(id) { return { "search-query": input, "search-status": status, "search-results": results }[id]; },
    createElement: element,
  };
  runScript("search.js", {
    document,
    fetch: async () => {
      if (fail) return { ok: false, status: 500 };
      return { ok: true, json: async () => posts };
    },
    console: { error() {} },
  });
  input.value = "azure api";
  await input.events.input();
  assert.match(status.textContent, /unavailable/);
  fail = false;
  await input.events.input();
  assert.equal(status.textContent, "1 post found.");
  assert.equal(results.children[0].children[0].href, "/first/");
  input.value = "not present";
  await input.events.input();
  assert.equal(status.textContent, "0 posts found.");
  input.value = "";
  await input.events.input();
  assert.equal(results.children.length, 0);
  assert.match(status.textContent, /Enter a search term/);
});

test("clearing a search prevents an in-flight response from displaying results", async () => {
  const input = element();
  const status = element();
  const results = element();
  let resolveIndex;
  const document = {
    currentScript: { dataset: { index: "/search-index.json" } },
    getElementById(id) { return { "search-query": input, "search-status": status, "search-results": results }[id]; },
    createElement: element,
  };
  runScript("search.js", {
    document,
    fetch: () => new Promise(resolve => { resolveIndex = resolve; }),
    console,
  });
  input.value = "azure";
  const pending = input.events.input();
  input.value = "";
  await input.events.input();
  resolveIndex({ ok: true, json: async () => [{ title: "Azure", categories: [] }] });
  await pending;
  assert.equal(results.children.length, 0);
  assert.match(status.textContent, /Enter a search term/);
});

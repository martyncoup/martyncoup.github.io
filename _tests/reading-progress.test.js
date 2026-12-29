const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setupProgress(scrollHeight, innerHeight, scrollY = 0) {
  const bar = { style: {} };
  const listeners = {};
  const window = {
    innerHeight,
    scrollY,
    addEventListener(event, callback) {
      listeners[event] = callback;
    },
  };
  const document = {
    documentElement: { scrollHeight },
    querySelector: () => bar,
  };
  const script = fs.readFileSync(path.join(__dirname, "../assets/js/reading-progress.js"), "utf8");
  vm.runInNewContext(script, { document, window });
  return { bar, document, listeners, window };
}

test("tracks and clamps progress as the page scrolls", () => {
  const { bar, listeners, window } = setupProgress(2000, 1000);
  assert.equal(bar.style.transform, "scaleX(0)");
  window.scrollY = 500;
  listeners.scroll();
  assert.equal(bar.style.transform, "scaleX(0.5)");
  window.scrollY = 1200;
  listeners.scroll();
  assert.equal(bar.style.transform, "scaleX(1)");
  window.scrollY = -10;
  listeners.scroll();
  assert.equal(bar.style.transform, "scaleX(0)");
});

test("updates on resize and completes when the page fits", () => {
  const { bar, listeners, window } = setupProgress(2000, 1000, 500);
  window.innerHeight = 1500;
  listeners.resize();
  assert.equal(bar.style.transform, "scaleX(1)");
  window.innerHeight = 2500;
  listeners.resize();
  assert.equal(bar.style.transform, "scaleX(1)");
});

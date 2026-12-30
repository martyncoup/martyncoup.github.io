const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { checkSite, parseArguments } = require("../scripts/check-site");

function createSite(files) {
  const siteDir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-site-check-"));
  for (const [name, contents] of Object.entries(files)) {
    const file = path.join(siteDir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
  }
  return siteDir;
}

test("checks internal links and fragments with a GitHub Pages base path", t => {
  const siteDir = createSite({
    "index.html": '<html lang="en"><body><a href="/repo/guide/#start">Guide</a></body></html>',
    "guide/index.html": '<html lang="en"><body><h2 id="start">Start</h2></body></html>',
  });
  t.after(() => fs.rmSync(siteDir, { recursive: true, force: true }));

  const result = checkSite(siteDir, { baseurl: "/repo", siteUrl: "https://example.test" });

  assert.deepEqual(result.errors, []);
  assert.equal(result.pagesChecked, 2);
});

test("reports broken local targets and accessibility smoke-check failures", t => {
  const siteDir = createSite({
    "index.html": '<html><body><img src="/missing.png"><a href="/missing/">Read</a>'
      + '<a href="/guide/#missing">Guide</a><input type="search" value="Search">'
      + '<select><option>Pick one</option></select><textarea>Message</textarea>'
      + "<button></button></body></html>",
    "guide/index.html": '<html lang="en"><body><h2 id="start">Start</h2></body></html>',
  });
  t.after(() => fs.rmSync(siteDir, { recursive: true, force: true }));

  const result = checkSite(siteDir, { siteUrl: "https://example.test" });

  assert.ok(result.errors.some(error => error.includes("missing a non-empty lang")));
  assert.ok(result.errors.some(error => error.includes("<img> is missing an alt")));
  assert.ok(result.errors.some(error => error.includes("missing local file")));
  assert.ok(result.errors.some(error => error.includes('fragment "missing"')));
  assert.ok(result.errors.some(error => error.includes("<input> has no accessible name")));
  assert.ok(result.errors.some(error => error.includes("<select> has no accessible name")));
  assert.ok(result.errors.some(error => error.includes("<textarea> has no accessible name")));
  assert.ok(result.errors.some(error => error.includes("<button> has no accessible name")));
});

test("accepts decorative images, labeled controls, and external links", t => {
  const siteDir = createSite({
    "index.html": '<html lang="en"><body><img src="image.png" alt="">'
      + '<label for="query">Search</label><input id="query" type="search">'
      + '<a href="https://external.test/">External</a>'
      + '<button aria-label="Open menu"></button></body></html>',
    "image.png": "image",
  });
  t.after(() => fs.rmSync(siteDir, { recursive: true, force: true }));

  const result = checkSite(siteDir, { siteUrl: "https://example.test" });

  assert.deepEqual(result.errors, []);
});

test("uses the generated feed to recognize absolute same-site links", t => {
  const siteDir = createSite({
    "feed.xml": "<rss><channel><title>Blog</title><link>https://example.test/</link></channel></rss>",
    "index.html": '<html lang="en"><body><a href="https://example.test/missing/">Missing</a></body></html>',
  });
  t.after(() => fs.rmSync(siteDir, { recursive: true, force: true }));

  const result = checkSite(siteDir);

  assert.ok(result.errors.some(error => error.includes('missing local file "https://example.test/missing/"')));
});

test("accepts an empty deployment base path", () => {
  assert.deepEqual(parseArguments(["--baseurl", ""]), {
    siteDir: "_site",
    baseurl: "",
    siteUrl: "",
  });
});

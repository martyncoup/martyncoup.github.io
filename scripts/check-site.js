const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("parse5");

const ignoredSchemes = /^(?:data|javascript|mailto|sms|tel):/i;
const nonLabelledInputTypes = new Set(["button", "hidden", "image", "reset", "submit"]);

function readAttribute(node, name) {
  return node.attrs?.find(attribute => attribute.name === name)?.value ?? null;
}

function getElements(node, elements = []) {
  if (node.tagName) elements.push(node);
  for (const child of node.childNodes ?? []) getElements(child, elements);
  return elements;
}

function getText(node) {
  if (node.nodeName === "#text") return node.value;
  return (node.childNodes ?? []).map(getText).join("");
}

function isDescendant(parent, target) {
  return (parent.childNodes ?? []).some(child => child === target || isDescendant(child, target));
}

function getAccessibleName(element, ids, elements) {
  const ariaLabel = readAttribute(element, "aria-label");
  if (ariaLabel?.trim()) return ariaLabel.trim();

  const labelledBy = readAttribute(element, "aria-labelledby");
  if (labelledBy) {
    const labelText = labelledBy
      .split(/\s+/)
      .map(id => ids.get(id))
      .filter(Boolean)
      .map(getText)
      .join(" ")
      .trim();
    if (labelText) return labelText;
  }

  const title = readAttribute(element, "title");
  if (title?.trim()) return title.trim();

  const isFormControl = ["input", "select", "textarea"].includes(element.tagName);
  const text = isFormControl ? "" : getText(element).trim();
  if (text) return text;

  if (element.tagName === "a") {
    const imageAlt = elements
      .filter(child => child.tagName === "img" && isDescendant(element, child))
      .map(image => readAttribute(image, "alt") ?? "")
      .join(" ")
      .trim();
    if (imageAlt) return imageAlt;
  }

  if (isFormControl) {
    const id = readAttribute(element, "id");
    const label = elements.find(child => child.tagName === "label"
      && ((id && readAttribute(child, "for") === id) || isDescendant(child, element)));
    if (label) return getText(label).trim();
  }

  return "";
}

function getPageUrl(siteDir, file) {
  const relativePath = path.relative(siteDir, file).split(path.sep).join("/");
  if (relativePath === "index.html") return "/";
  if (relativePath.endsWith("/index.html")) {
    return `/${relativePath.slice(0, -"index.html".length)}`;
  }
  return `/${relativePath}`;
}

function getHtmlFiles(siteDir) {
  const files = [];
  for (const entry of fs.readdirSync(siteDir, { withFileTypes: true })) {
    const entryPath = path.join(siteDir, entry.name);
    if (entry.isDirectory()) files.push(...getHtmlFiles(entryPath));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(entryPath);
  }
  return files;
}

function resolveSiteFile(siteDir, pathname, baseurl) {
  let sitePath = decodeURIComponent(pathname);
  const basePath = baseurl.replace(/\/+$/, "");
  if (basePath && (sitePath === basePath || sitePath.startsWith(`${basePath}/`))) {
    sitePath = sitePath.slice(basePath.length) || "/";
  }

  const candidate = path.resolve(siteDir, `.${sitePath}`);
  const relativeCandidate = path.relative(siteDir, candidate);
  if (relativeCandidate.startsWith("..") || path.isAbsolute(relativeCandidate)) return null;

  const candidates = [candidate];
  if (sitePath.endsWith("/")) candidates.push(path.join(candidate, "index.html"));
  else if (!path.extname(sitePath)) candidates.push(`${candidate}.html`, path.join(candidate, "index.html"));

  return candidates.find(file => fs.existsSync(file) && fs.statSync(file).isFile()) ?? null;
}

function getSiteOrigin(siteDir, siteUrl) {
  if (siteUrl) return new URL(siteUrl).origin;

  const feedPath = path.join(siteDir, "feed.xml");
  if (!fs.existsSync(feedPath)) return "https://local.test";

  const feed = fs.readFileSync(feedPath, "utf8");
  const match = feed.match(/<channel>\s*<title>[\s\S]*?<\/title>\s*<link>([^<]+)<\/link>/);
  return match ? new URL(match[1].trim()).origin : "https://local.test";
}

function checkAccessibility(page, errors) {
  const { displayPath, elements } = page;
  const html = elements.find(element => element.tagName === "html");
  if (!readAttribute(html ?? {}, "lang")?.trim()) {
    errors.push(`${displayPath}: <html> is missing a non-empty lang attribute`);
  }

  const ids = new Map();
  for (const element of elements) {
    const id = readAttribute(element, "id");
    if (id) ids.set(id, element);
  }

  for (const element of elements) {
    if (element.tagName === "img" && readAttribute(element, "alt") === null) {
      errors.push(`${displayPath}: <img> is missing an alt attribute`);
    }

    const isNamedLink = element.tagName === "a" && readAttribute(element, "href") !== null;
    const isButton = element.tagName === "button" && readAttribute(element, "hidden") === null;
    const isInput = element.tagName === "input"
      && !nonLabelledInputTypes.has((readAttribute(element, "type") ?? "text").toLowerCase());
    const isFormControl = isInput || element.tagName === "select" || element.tagName === "textarea";

    if (readAttribute(element, "aria-hidden") === "true") continue;

    if ((isNamedLink || isButton || isFormControl) && !getAccessibleName(element, ids, elements)) {
      const label = isNamedLink ? "<a>" : isButton ? "<button>" : `<${element.tagName}>`;
      errors.push(`${displayPath}: ${label} has no accessible name`);
    }
  }
}

function checkLink(page, element, attribute, siteDir, baseurl, siteUrl, pagesByFile, errors) {
  const reference = readAttribute(element, attribute);
  if (!reference || ignoredSchemes.test(reference)) return;

  let target;
  try {
    target = new URL(reference, `${siteUrl}${page.url}`);
  } catch {
    errors.push(`${page.displayPath}: invalid ${attribute} URL "${reference}"`);
    return;
  }

  if (target.origin !== siteUrl.origin) return;

  const targetFile = resolveSiteFile(siteDir, target.pathname, baseurl);
  if (!targetFile) {
    errors.push(`${page.displayPath}: ${attribute} points to missing local file "${reference}"`);
    return;
  }

  if (target.hash && targetFile.endsWith(".html")) {
    const targetPage = pagesByFile.get(targetFile);
    if (targetPage) {
      const fragment = decodeURIComponent(target.hash.slice(1));
      const exists = targetPage.elements.some(element =>
        readAttribute(element, "id") === fragment
        || (element.tagName === "a" && readAttribute(element, "name") === fragment));
      if (!exists) {
        errors.push(`${page.displayPath}: fragment "${target.hash.slice(1)}" does not exist in "${reference}"`);
      }
    }
  }
}

function checkSite(siteDir, { baseurl = "", siteUrl = "" } = {}) {
  const root = path.resolve(siteDir);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    throw new Error(`Site directory does not exist: ${root}`);
  }

  const siteOrigin = getSiteOrigin(root, siteUrl);
  const htmlFiles = getHtmlFiles(root);
  if (htmlFiles.length === 0) throw new Error(`No HTML files found in site directory: ${root}`);

  const pages = htmlFiles.map(file => {
    const html = fs.readFileSync(file, "utf8");
    return {
      file,
      url: getPageUrl(root, file),
      displayPath: path.relative(root, file).split(path.sep).join("/"),
      elements: getElements(parse(html)),
    };
  });
  const pagesByFile = new Map(pages.map(page => [page.file, page]));
  const errors = [];
  const checkedAttributes = new Map([
    ["a", ["href"]],
    ["area", ["href"]],
    ["img", ["src"]],
    ["link", ["href"]],
    ["script", ["src"]],
    ["source", ["src"]],
    ["iframe", ["src"]],
  ]);

  for (const page of pages) {
    checkAccessibility(page, errors);
    for (const element of page.elements) {
      for (const attribute of checkedAttributes.get(element.tagName) ?? []) {
        checkLink(page, element, attribute, root, baseurl, new URL(siteOrigin), pagesByFile, errors);
      }
    }
  }

  return { errors, pagesChecked: pages.length };
}

function parseArguments(args) {
  const options = { siteDir: "_site", baseurl: "", siteUrl: "" };
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (!["--site-dir", "--baseurl", "--site-url"].includes(key) || index + 1 >= args.length) {
      throw new Error(`Unknown or incomplete argument: ${key}`);
    }
    const option = { "--site-dir": "siteDir", "--baseurl": "baseurl", "--site-url": "siteUrl" }[key];
    const value = args[++index];
    if (!value && key !== "--baseurl") throw new Error(`Missing value for ${key}`);
    options[option] = value;
  }
  return options;
}

function main() {
  try {
    const options = parseArguments(process.argv.slice(2));
    const result = checkSite(options.siteDir, options);
    if (result.errors.length > 0) {
      console.error(`Site checks failed with ${result.errors.length} issue(s):`);
      for (const error of result.errors) console.error(`- ${error}`);
      return 1;
    }
    console.log(`Site checks passed for ${result.pagesChecked} HTML page(s).`);
    return 0;
  } catch (error) {
    console.error(error.message);
    return 2;
  }
}

if (require.main === module) process.exitCode = main();

module.exports = { checkSite, parseArguments };

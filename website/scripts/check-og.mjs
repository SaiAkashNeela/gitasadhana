#!/usr/bin/env node
// Checks the link previews of every built page: each one needs its full set of Open Graph and
// Twitter tags, with a card image that exists at the size the tags give. Lists the pages that
// fall short and exits with an error, which fails the build. `build.sh` runs it last.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_URL as SITE } from "../js/config.js";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const REQUIRED = [
  "og:type", "og:site_name", "og:title", "og:description", "og:url", "og:locale",
  "og:image", "og:image:type", "og:image:width", "og:image:height", "og:image:alt",
  "twitter:card", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt",
];
const NOT_PAGES = new Set(["assets", "css", "data", "i18n-source", "js", "scripts", "vendor"]);

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (dir !== WEB || !NOT_PAGES.has(entry.name)) yield* htmlFiles(join(dir, entry.name));
    } else if (entry.name.endsWith(".html")) {
      yield join(dir, entry.name);
    }
  }
}

/** "1200x630" from a JPEG's frame header, or why it can't be read. */
const sizes = new Map();
function jpegSize(url) {
  if (!sizes.has(url)) sizes.set(url, readSize(join(WEB, url.slice(SITE.length))));
  return sizes.get(url);
}
function readSize(file) {
  let data;
  try {
    data = readFileSync(file);
  } catch {
    return "no such file";
  }
  if (data.length < 4 || data.readUInt16BE(0) !== 0xffd8) return "not a JPEG";
  for (let i = 2; i + 9 < data.length; i += 2 + data.readUInt16BE(i + 2)) {
    const marker = data[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return `${data.readUInt16BE(i + 7)}x${data.readUInt16BE(i + 5)}`;
  }
  return "no size in the JPEG";
}

function problems(file) {
  const html = readFileSync(join(WEB, file), "utf8");
  const head = html.slice(0, html.indexOf("</head>"));
  const tags = new Map();
  const found = [];
  let alternateLocales = 0;
  for (const [, key, value] of head.matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)">/g)) {
    if (key === "og:locale:alternate") alternateLocales++;
    else if (tags.has(key)) found.push(`${key} appears twice`);
    else tags.set(key, value.trim());
  }
  for (const key of REQUIRED) if (!tags.get(key)) found.push(`missing ${key}`);
  const expect = (key, want) => tags.get(key) && tags.get(key) !== want && found.push(`${key} is "${tags.get(key)}", not "${want}"`);

  const [, chapter, verse] = file.match(/(?:^|\/)chapter\/(\d+)\/(?:verse\/(\d+)\/)?index\.html$/) ?? [];
  expect("og:type", chapter ? "article" : "website");
  expect("twitter:card", "summary_large_image");
  if (verse) {
    for (const key of ["og:title", "og:description"]) {
      if (!tags.get(key)?.includes(`${chapter}.${verse}`)) found.push(`${key} does not name verse ${chapter}.${verse}`);
    }
  }

  // Pages at a clean URL are their own address; the root templates point at one (see build-website-seo.mjs).
  if (file.endsWith("index.html")) expect("og:url", `${SITE}/${file.slice(0, -"index.html".length)}`);
  else if (!tags.get("og:url")?.startsWith(`${SITE}/`)) found.push(`og:url is not on ${SITE}`);
  const canonical = head.match(/<link rel="canonical" href="([^"]*)">/)?.[1];
  if (canonical) expect("og:url", canonical);

  const translations = (head.match(/<link rel="alternate" hreflang="(?!x-default)/g) ?? []).length;
  if (translations && alternateLocales !== translations - 1) found.push(`${alternateLocales} og:locale:alternate tags, not ${translations - 1}`);

  const image = tags.get("og:image");
  if (image) {
    expect("twitter:image", image);
    expect("og:image:type", "image/jpeg");
    expect("og:image:width", "1200");
    expect("og:image:height", "630");
    const size = image.startsWith(`${SITE}/`) ? jpegSize(image) : `not on ${SITE}`;
    if (size !== "1200x630") found.push(`og:image ${image}: ${size}`);
  }
  return found;
}

let pages = 0;
let bad = 0;
for (const path of htmlFiles(WEB)) {
  const file = relative(WEB, path);
  const found = problems(file);
  pages++;
  if (!found.length) continue;
  bad++;
  if (bad <= 50) console.error(`${file}: ${found.join("; ")}`);
}
if (bad > 50) console.error(`… and ${bad - 50} more pages`);
console.log(`website link previews: ${pages} pages, ${sizes.size} card images, ${bad} pages with problems`);
if (bad || !pages) process.exit(1);

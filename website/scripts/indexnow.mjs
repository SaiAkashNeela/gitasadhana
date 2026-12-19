#!/usr/bin/env node
// Tells IndexNow search engines (Bing, Yandex, Seznam, Naver and others that share submissions)
// which pages changed. Run it after a deploy, from the repo root, once the site is built:
//
//   bun website/scripts/indexnow.mjs             key pages: home, app, about, chapters, wisdom in
//                                                every language, and the 18 English chapters
//   bun website/scripts/indexnow.mjs --all       every URL in the built sitemaps
//   bun website/scripts/indexnow.mjs --dry-run   print what would be sent, send nothing
//
// The key is the 32-character name of website/<key>.txt, which holds the key itself and is served
// at https://gitasadhana.com/<key>.txt so the engines can check the submission is ours.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const { SITE_URL } = await import(pathToFileURL(join(WEB, "js/config.js")).href);
const ENDPOINT = "https://api.indexnow.org/indexnow";
const BATCH = 10000; // the most URLs IndexNow takes in one request

const args = new Set(process.argv.slice(2));
const keyFile = readdirSync(WEB).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("No IndexNow key file (website/<32 hex>.txt) found.");
const key = keyFile.slice(0, -4);
if (readFileSync(join(WEB, keyFile), "utf8").trim() !== key) throw new Error(`${keyFile} must contain exactly its own name.`);

// Every <loc> in the per-language sitemaps that build-website-seo.mjs wrote.
const sitemapUrls = () => {
  const index = readFileSync(join(WEB, "sitemap.xml"), "utf8");
  const files = [...index.matchAll(/<loc>[^<]*\/(sitemap-[\w-]+\.xml)<\/loc>/g)].map((m) => m[1]);
  return files.flatMap((f) => [...readFileSync(join(WEB, f), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&")));
};

function keyPages(all) {
  const site = new URL(SITE_URL).origin;
  const path = (u) => u.slice(site.length).replace(/^\/(hi|sa|te|ta|kn|ml|bn|gu|mr|pa|ne)(?=\/)/, "");
  return all.filter((u) => {
    const p = path(u);
    return ["/", "/app/", "/about/", "/chapters/", "/wisdom/"].includes(p) || (u === `${site}${p}` && /^\/chapter\/\d+\/$/.test(p));
  });
}

const all = sitemapUrls();
const urls = args.has("--all") ? all : keyPages(all);
const host = new URL(SITE_URL).host;
console.log(`IndexNow: ${urls.length} URLs for ${host} (key ${key})`);

for (let i = 0; i < urls.length; i += BATCH) {
  const urlList = urls.slice(i, i + BATCH);
  const body = { host, key, keyLocation: `${SITE_URL}/${keyFile}`, urlList };
  if (args.has("--dry-run")) {
    console.log(JSON.stringify({ ...body, urlList: [...urlList.slice(0, 8), ...(urlList.length > 8 ? [`… ${urlList.length - 8} more`] : [])] }, null, 2));
    continue;
  }
  const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(body) });
  // 200 OK and 202 Accepted both mean the batch was taken; anything else is worth reading.
  console.log(`batch ${i / BATCH + 1}: ${res.status} ${res.statusText}${res.ok ? "" : ` ${await res.text()}`}`);
  if (!res.ok) process.exitCode = 1;
}

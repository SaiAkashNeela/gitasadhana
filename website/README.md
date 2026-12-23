# Gita Sadhana website

The web version of Gita Sadhana at **https://gitasadhana.com**. It is written in plain HTML, CSS and
JavaScript modules: no framework, no bundler and no build step to run the code. A build script only
pre-renders the Gita's pages for search engines and AI assistants.

It covers everything the app does except reminders: all 18 chapters and 701 verses in 12 languages,
verse-by-verse recitation (speed, repeat, lock-screen controls, auto-advance), offline downloads,
bookmarks, favourites, notes, reading history, streaks and calendar, themes, daily verse and wisdom,
search, Gita AI, Google sign-in with cloud sync, contact and correction forms, and light/dark themes.
It works on phones, tablets and desktops, and installs as an app (PWA) with offline support.

The native app is on the [App Store](https://apps.apple.com/app/id6833198350) (iPhone and iPad) and
[Google Play](https://play.google.com/store/apps/details?id=app.gitasadhana.com) (Android). The home
page and every footer link to both with the official badges (`assets/badges/`; links in
`js/stores.js`).

Made by [Sai Akash Neela](https://saiakashneela.com) with [GeeksDesigns](https://geeksdesigns.com) ·
Open source on [GitHub](https://github.com/SaiAkashNeela/gitasadhana)

## Run it

From the repo root (nothing to install):

```bash
bash website/scripts/build.sh              # build data + pre-rendered pages
bunx http-server website -p 5500 -c-1      # serve on http://localhost:5500
```

Any static server works. Every page
sets `<base href="/">`, so the site must be served from the root of a host, not a subfolder.

## Deploy

Any static host works. On **Cloudflare Pages**:

| Setting | Value |
| --- | --- |
| Build command | `bash website/scripts/build.sh` |
| Output directory | `website` |

`_headers` sets caching and security headers on Cloudflare Pages and Netlify. On other hosts, set
`Cache-Control` for `/assets/*` and `/vendor/*`, `no-cache` for `/sw.js`, and serve `404.html` for
missing paths.

Before the first deploy:

1. **Google sign-in.** In Google Cloud Console (project `822836118890`), open the web OAuth client
   `822836118890-c0phehll…` and add `https://gitasadhana.com` (and any preview or local origin, e.g.
   `http://localhost:5500`) under **Authorized JavaScript origins**. Until then the Google button
   shows "origin not allowed".
2. **Search Console and Bing Webmaster Tools.** Verify `gitasadhana.com`, then submit
   `https://gitasadhana.com/sitemap.xml` in both.

## Configuration

`js/config.js` holds the API address, the Google web client ID, the audio host, the site address
(`SITE_URL`, used for canonical links) and the owner credit shown in every footer.

## How pages are built

| Command | What it does |
| --- | --- |
| `bash scripts/build.sh` | Runs the three scripts below |
| `scripts/build-website-data.mjs` | Copies Gita content from `app/src/data/` and `app/assets/gita/` into `data/`, and writes the interface strings for 12 languages (`data/i18n/`) from the app's dictionaries plus `i18n-source/web-strings.json` (web-only strings) |
| `scripts/build-website-seo.mjs` | Pre-renders every content page in every language and writes the sitemaps, `robots.txt`, `llms.txt`, `llms-full.txt`, chapter Markdown and `humans.txt` |
| `scripts/check-og.mjs` | Checks that every built page has all its Open Graph and Twitter tags and that its card image exists; fails the build if not |
| `bun scripts/indexnow.mjs` | Sends changed pages to IndexNow after a deploy (see below) |
| `bun scripts/build-website-og.mjs` | Draws the 1200×630 link-preview cards in `assets/og/` with Chrome: home and chapters in 12 languages, every verse in English and Hindi (committed; rerun only when chapter names, verse text or art change; add `chapters` or `verses` to draw only those, and set `CHROME_PATH` to use another Chromium) |
| `bash scripts/build-website-images.sh` | Makes web-sized artwork and icons from the app's assets (macOS `sips`) |

The root `*.html` files are the templates: the SEO script fills their `<!-- seo -->`,
`<!-- content -->` and `<!-- after -->` blocks, so they can be rebuilt any number of times. The
generated folders (`chapter/`, `hi/`, `sitemap-*.xml` and so on) are in `.gitignore`.

## URLs

English has no prefix; the other 11 languages add theirs (`hi`, `sa`, `te`, `ta`, `kn`, `ml`, `bn`,
`gu`, `mr`, `pa`, `ne`).

| Page | English | Hindi |
| --- | --- | --- |
| Home | `/` | `/hi/` |
| Chapters | `/chapters/` | `/hi/chapters/` |
| Chapter | `/chapter/2/` | `/hi/chapter/2/` |
| Verse | `/chapter/2/verse/47/` | `/hi/chapter/2/verse/47/` |
| Wisdom, themes | `/wisdom/`, `/theme/devotion/` | `/hi/wisdom/`, `/hi/theme/devotion/` |
| The app, about | `/app/`, `/about/` | `/hi/app/`, `/hi/about/` |
| Gita AI, contact, privacy, terms | `/ai/`, `/contact/`, `/privacy/`, `/terms/` | (shown in the reader's language) |

Content pages take their language from the URL; everything else (settings, saved, notes, history,
journey, offline, search) follows the language the reader picked. Switching language on a content
page moves to the same page in the new language. Old links such as `verse.html?v=2.47` still work.

## Search engines and AI assistants

- **Pre-rendered HTML.** 8,764 pages (729 per language plus 4) carry the full text: Sanskrit,
  transliteration, translation, word meanings, reflection and essence. Crawlers that don't run
  JavaScript (most AI crawlers) read everything.
- **Every page** has its title, meta description, canonical URL, `hreflang` alternates for all 12
  languages plus `x-default`, Open Graph and Twitter cards with a card image in the page's
  language, and author credit. English and Hindi verses have their own card (the reference, the
  first line in Sanskrit and the start of the translation); verses in the other languages use
  their chapter's card, and pages without a card of their own use the home card.
- **Brand.** The home page's heading is "Gita Sadhana", with a short intro saying what it is,
  that gitasadhana.com is its official website and where the app is. Every title ends with (or,
  on home pages, starts with) "Gita Sadhana". `/app/` (the store apps, screenshots and questions)
  and `/about/` (who makes it, open source, contact) answer searches for the name, and every
  footer links to both. The brand's spelling in each script is the `brandName` web string.
- **Structured data (JSON-LD):** one graph with fixed ids on every page: `Organization`
  (`/#organization`: the brand's other spellings, logo, contact, and the store listings and GitHub
  as `sameAs`), `Person` (`/#founder`), `WebSite` (`/#website`, with a `SearchAction`) and the
  Gita as a `Book`; plus `WebApplication` and a `MobileApplication` for each store listing
  (`/#app-ios`, `/#app-android`) on the home page and `/app/`, `FAQPage` on the English home page
  and `/app/`, `AboutPage` on `/about/`,
  `Chapter` and `ItemList` on chapter pages, and `Quotation` (with its translation and recitation
  as an `AudioObject`), `Article` (reflection) and `BreadcrumbList` on verse pages.
- **Sitemaps:** `sitemap.xml` indexes one sitemap per language (with `xhtml:link` alternates and
  image entries) and `sitemap-pages.xml`.
- **robots.txt** allows every search engine and AI crawler by name and points to the sitemap and
  `llms.txt`.
- **llms.txt** follows [llmstxt.org](https://llmstxt.org): what the site is, how verses are
  addressed, and links to every chapter. `llms-full.txt` holds the whole Gita in English, and
  every chapter is also available as Markdown at `/chapter/<n>.md`.
- **IndexNow.** `<key>.txt` holds the IndexNow key. After a deploy,
  `bun website/scripts/indexnow.mjs` (from the repo root, after a build) sends the key pages to
  IndexNow; `--all` sends every URL in the sitemaps and `--dry-run` only prints them.
- **Personal pages** (saved, notes, history, settings, search and so on) are `noindex`.
- The English home page ends with an about section and common questions. It is written in English
  only, so it is hidden when the reader's language is another one.

## Code

```
index.html, *.html   page templates (one per screen)
css/styles.css       design tokens, layout (sidebar / rail / tab bar) and components
js/config.js         deployment settings and owner credit
js/stores.js         App Store and Google Play links and badges (also used by the SEO build)
js/i18n.js           languages, strings, page language
js/route.js          clean URLs and link builders
js/titles.js         page titles, shared with the SEO build
js/gita.js           chapters, verses, translations, search, themes
js/progress.js       streaks, bookmarks, notes, settings, cloud sync (same storage keys as the app)
js/auth.js, api.js   Google sign-in and the Cloudflare Worker API
js/player.js         recitation player
js/offline.js        saved recitations (Cache Storage, through the API's audio proxy)
js/ui.js             page shell, language menu, toasts, dialogs
js/pages/*.js        one module per page
sw.js                service worker (offline pages, code and art)
vendor/phosphor/     Phosphor icon font (regular, fill, duotone)
assets/              fonts, art, icons, link-preview cards, app screenshots (screens/)
scripts/             build scripts (data, pre-rendered pages, link-preview cards, images)
```

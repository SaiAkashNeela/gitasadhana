// The Gita Sadhana app on the App Store and Google Play: links and the official badges
// (assets/badges/, unmodified artwork; Google's built-in padding trimmed so both are the same
// height). Shared by the page shell, the home page and the SEO build, so it imports nothing.
export const STORES = {
  appStore: "https://apps.apple.com/app/id6833198350",
  googlePlay: "https://play.google.com/store/apps/details?id=app.gitasadhana.com",
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Both badges as links. t is the page's string lookup; lazy for badges below the fold. */
export function storeBadges(t, { lazy = false } = {}) {
  const load = lazy ? ' loading="lazy"' : "";
  return `<a href="${STORES.appStore}" rel="noopener" target="_blank"><img src="assets/badges/app-store.svg" alt="${esc(t("appStoreBadge"))}" width="120" height="40"${load}></a>`
    + `<a href="${STORES.googlePlay}" rel="noopener" target="_blank"><img src="assets/badges/google-play.png" alt="${esc(t("googlePlayBadge"))}" width="134" height="40"${load}></a>`;
}

/** The "Get the app" card under the verse of the day on the home page. */
export function appCard(t) {
  return `<section class="app-card" aria-labelledby="get-app">
        <img class="app-icon" src="assets/icons/icon-192.png" alt="" width="64" height="64">
        <div class="col-text">
          <h2 class="heading" id="get-app">${esc(t("getTheApp"))}</h2>
          <p class="soft small">${esc(t("getTheAppText"))}</p>
        </div>
        <div class="store-badges">${storeBadges(t)}</div>
      </section>`;
}

/** The badge row at the top of every footer. */
export function footerBadges(t) {
  return `<div class="store-badges" role="group" aria-label="${esc(t("getTheApp"))}">${storeBadges(t, { lazy: true })}</div>`;
}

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

const PROMPT_KEY = "gs.appPrompt";
const PROMPT_EVERY = 30 * 24 * 3600 * 1000; // ask again at most once a month

/** On phones (not inside the installed web app), invite the visitor to the store apps once. */
export function maybeShowAppPrompt(t) {
  try {
    const phone = matchMedia("(max-width: 760px)").matches && matchMedia("(pointer: coarse)").matches;
    const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const last = Number(localStorage.getItem(PROMPT_KEY) || 0);
    if (!phone || installed || Date.now() - last < PROMPT_EVERY) return;
  } catch { return; }
  setTimeout(() => {
    if (document.querySelector("dialog[open]")) return;
    try { localStorage.setItem(PROMPT_KEY, String(Date.now())); } catch {}
    const d = document.createElement("dialog");
    d.className = "app-prompt";
    d.setAttribute("aria-labelledby", "app-prompt-title");
    d.innerHTML = `<form method="dialog" class="dlg">
        <img class="app-icon" src="assets/icons/icon-192.png" alt="" width="72" height="72">
        <h2 class="heading" id="app-prompt-title">${esc(t("getTheApp"))}</h2>
        <p class="soft">${esc(t("getTheAppText"))}</p>
        <div class="store-badges">${storeBadges(t)}</div>
        <button class="btn secondary sm" value="later">${esc(t("notNow"))}</button>
      </form>`;
    document.body.appendChild(d);
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); // tap outside closes
    d.addEventListener("close", () => d.remove());
    d.showModal();
  }, 1500);
}

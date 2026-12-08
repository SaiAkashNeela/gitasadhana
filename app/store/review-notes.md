# App Review notes (App Store Connect → App Review Information → Notes)

Pushed with the App Store Connect API; the recording is attached there as `gita-review.mp4`.
Apple caps Review Notes at 4000 characters, so keep this tight.

---

SCREEN RECORDING: attached (gita-review.mp4), recorded on a physical iPhone 15 Pro on iOS 27.2.1. It starts at launch and shows reading a chapter and verse, verse-by-verse audio, search, Gita AI, changing language, Sign in with Apple, a bookmark and note syncing, and Account > Delete account (account and data removed, app returns to the signed-out state).

1. PURPOSE AND AUDIENCE
Gita Sadhana is a reading, listening and reflection companion for the Bhagavad Gita (Hindu scripture): all 18 chapters and 701 verses with Sanskrit, transliteration, word meanings, translation, reflection and summary in 12 languages. For anyone who wants a daily Gita practice: recitation audio, offline downloads, verse of the day, optional local reminders, bookmarks, private notes, streaks, and Gita AI, which answers questions about the Gita's teachings. Free, no ads, no in-app purchases, no subscriptions.

2. SETUP AND ACCESS
No account, credentials or sample files needed; every feature works signed out. Sign-in is optional and only backs up bookmarks, notes and reading progress.
- Read: Home tab > chapter > verse. Listen: play button on a verse or chapter; continues to the next verse, works from the lock screen; Download saves a chapter offline.
- Gita AI: AI tab > ask e.g. "How do I deal with anger?" (daily limit; larger when signed in).
- Language: Settings > Language.
- Sign in: Profile tab > Sign in with Apple or Google. Any Apple ID works; no demo account because nothing is gated.
- Delete account: Profile tab > gear > Account > Delete account > confirm. Deletes the server account and all synced data immediately.
- Notes are private to the user and never shown to others, so there is no user-to-user content and no reporting or blocking needed.

3. EXTERNAL SERVICES
- Sign in with Apple and Google Sign-In (authentication only; we receive name and email).
- Our own API on Cloudflare Workers + D1 (account, synced data, Gita AI requests, contact forms); Cloudflare Email Service for contact and welcome emails.
- Google Gemini via Google Cloud Vertex AI powers Gita AI, through our API with a system prompt limited to the Gita; provider safety filters apply; rate-limited per device and account.
- Audio recitations stream from our own server via our API.
- Expo EAS Update for JavaScript/content updates (Guideline 3.3.1(B)).
- No analytics, ads, crash-reporting or payment SDKs; no tracking.

4. REGIONAL DIFFERENCES: none. Same features and content everywhere; the 12 languages are chosen in Settings, not by region.

5. REGULATED INDUSTRY / THIRD-PARTY MATERIAL: not regulated. The Bhagavad Gita is an ancient public-domain text. Translations, word meanings, reflections, artwork and recitations are our own work; no licensed third-party material. Open source (MIT): github.com/SaiAkashNeela/gitasadhana

6. CHANGES SINCE THE PREVIOUS BUILD (1.1.1 build 6 -> 1.1.2 build 7)
- Adopted the UIKit scene life cycle so builds made with the iOS 27 SDK launch (build 6 used the iOS 26.5 SDK and was unaffected).
- Updated Expo SDK 57 packages to the latest patch versions.
- Notifications "Clear all" now uses the app's own button style.
No features added or removed; account, sign-in, Gita AI, audio and content are unchanged.

Contact: Sai Akash Neela, hello@gitasadhana.com

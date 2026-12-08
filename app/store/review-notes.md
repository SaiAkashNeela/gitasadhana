# App Review notes (App Store Connect → App Review Information → Notes)

Pasted as plain text. Keep the recording link current; the rest changes rarely.

---

SCREEN RECORDING
<link to recording — physical iPhone, latest iOS>
It starts at launch and shows: reading a chapter and a verse, verse-by-verse audio, search, Gita AI, changing language, Sign in with Apple, bookmarking and a note syncing to the account, and Account → Delete account (the account and its data are removed and the app returns to the signed-out state).

1. PURPOSE AND AUDIENCE
Gita Sadhana is a reading, listening and reflection companion for the Bhagavad Gita, the Hindu scripture. It holds all 18 chapters and 701 verses with the Sanskrit text, transliteration, word-by-word meanings, a translation, a reflection and a summary, in 12 languages (English, Hindi, Sanskrit, Telugu, Tamil, Kannada, Malayalam, Bengali, Gujarati, Marathi, Punjabi, Nepali). It is for anyone who wants to read or hear the Gita daily: verse-by-verse recitation, offline downloads, a verse of the day, optional local reminders, bookmarks, private notes, reading streaks and "Gita AI", which answers questions about the Gita's teachings. The app is free, has no ads, no in-app purchases and no subscriptions. Rated 13+ on Google Play; no age restriction is needed on the App Store.

2. SETUP AND ACCESS
No account, credentials or sample files are needed. Every feature works signed out, straight after install. Sign in is optional and only backs up bookmarks, notes and reading progress so they appear on another device and at gitasadhana.com.
- Read: Home tab → a chapter → a verse. Swipe or use the arrows for the next verse.
- Listen: the play button on any verse or chapter; playback continues to the next verse and works from the lock screen. "Download" on a chapter saves it for offline listening.
- Gita AI: the AI tab → type a question such as "How do I deal with anger?" Guests get a small daily limit; signed-in users a larger one.
- Language: Settings → Language.
- Sign in: Profile tab → Sign in with Apple or Google. Any Apple ID works; there is no demo account because nothing is gated behind sign-in.
- Delete account: Profile tab → gear (Account) → Delete account → confirm. This deletes the server-side account and all synced data immediately.
- Notes are private to the user and are never shown to other users, so there is no user-to-user content and no reporting or blocking needed.

3. EXTERNAL SERVICES
- Sign in with Apple and Google Sign-In (authentication only; we receive name and email).
- Our own API on Cloudflare Workers with Cloudflare D1 (account, synced bookmarks/notes/progress, Gita AI requests, contact and correction forms). Cloudflare Email Service sends the contact, correction and welcome emails.
- Google Gemini via Google Cloud Vertex AI powers Gita AI. Questions are sent to our API, which calls Gemini with a system prompt that restricts answers to the Gita; the provider's safety filters apply. Usage is rate-limited per guest device and per account.
- Audio recitations stream from our own server (gita.saiakash.dev) through our API.
- Expo EAS Update delivers JavaScript and content updates (no change to the app's native code or purpose, per Guideline 3.3.1(B)).
- No analytics SDK, no ads SDK, no crash reporting SDK, no payment processor, no tracking.

4. REGIONAL DIFFERENCES
None. The same features and content are available in every region. The 12 languages are chosen by the user in Settings, not by region.

5. REGULATED INDUSTRY / THIRD-PARTY MATERIAL
Not a regulated industry. The Bhagavad Gita is an ancient public-domain text. The translations, word meanings, reflections, artwork and audio recitations are our own work, created for this app; no third-party licensed material is used. The app is open source under the MIT licence: github.com/SaiAkashNeela/gitasadhana.

6. WHAT CHANGED SINCE THE PREVIOUS SUBMISSION (1.1.1 build 6 → 1.1.2 build 7)
- Adopted the UIKit scene life cycle (UIApplicationSceneManifest + scene delegate) so the app launches when built with the iOS 27 SDK. Build 6 was compiled with the iOS 26.5 SDK and did not crash; this is forward compatibility only.
- Updated the Expo SDK 57 packages to their latest patch versions (expo 57.0.34).
- The "Clear all" button on the Notifications screen now uses the app's own button style instead of a plain text control in the navigation bar.
No features were added or removed. Account, sign-in, Gita AI, audio and content are unchanged.

Contact: Sai Akash Neela, hello@gitasadhana.com

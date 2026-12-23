# Store search choices (1.2.0)

Why the listing text in `store.config.json` (App Store) and `play-listing.md` (Google Play) reads the
way it does. Checked in December 2026.

## App Store keywords

- **At most 100 bytes per locale, not just 100 characters.** App Store Connect Help says "up to 100
  bytes"; Apple's search guide says "100 characters". An Indic letter takes 3 bytes, so the two limits
  differ a lot. Staying under 100 bytes satisfies both. If App Store Connect turns out to accept 100
  characters, the Indic locales have room for about 25 to 38 more characters each.
- **No repeats.** A word in a locale's title or subtitle is not in its keywords, and there are no plurals
  next to singulars. Different spellings (shlok, sloka, slokam) are kept: people type all of them.
- **Latin spellings and native script together**, because people search the Gita both ways.
- **`en-GB` matters most for India**: it is the default language of the Indian App Store. It carries the
  brand as one word (`gitasadhana`) and the names of Indian languages. The Indic locales drop
  `gitasadhana` to make room. ASO vendors report that Apple searches all of a storefront's locales;
  Apple's own pages that we read do not say so.
- **Left out on purpose:** "meditation" (the app has no meditation feature), other books and editions,
  other apps' names, and any trademark.

| Locale | Added | Dropped |
| --- | --- | --- |
| en-US, en-AU, en-CA | daily, widget, vedic | srimad, mahabharata |
| en-GB | saar, kannada, marathi, widget, daily | sanskrit, hindu, arjuna, srimad |
| hi | bhagwat, saar, path, भगवत, सार, उपदेश | gitasadhana, bhagavad, arjuna, भगवद्गीता |
| te-IN | bhagavath, audio, భగవత్ | gitasadhana, geeta, sanskrit |
| ta-IN | bhagavath, geethai, உபதேசம் | gitasadhana, geetha, sanskrit, கீதா |
| kn-IN | audio, adhyay, ಸಾರ | gitasadhana, arjuna |
| ml-IN | bhagavath, കൃഷ്ണ, പാരായണം | gitasadhana, sanskrit, കൃഷ്ണൻ |
| bn-BD | path, ভগবত, পাঠ, বাণী | gitasadhana, sanskrit, কৃষ্ণ |
| gu-IN | bhagwat, saar, સાર, ભગવત, ઉપદેશ | gitasadhana, bhagavad, sanskrit, સંસ્કૃત |
| mr-IN | bhagwat, saar, adhyay, arth, भगवत, सार | gitasadhana, कृष्ण, श्रीमद् |
| pa-IN | bhagwat, path, ਭਗਵਤ, ਪਾਠ | gitasadhana, sanskrit, arjuna |

The spellings come from Google autocomplete, for example "bhagwat geeta shlok", "bhagavath geethai
tamil", "geetha slokam malayalam", "गीता सार", "ભગવત ગીતા", "ভগবত গীতা পাঠ", "ഭഗവദ്ഗീത പാരായണം" and
"verse of the day widget". Autocomplete shows how people phrase a search, not how many do.

## Other text

- **Titles and subtitles are unchanged.** They already hold the core terms: Bhagavad Gita, Geeta,
  shloka, audio, meaning and the language name.
- **Descriptions** open with one new paragraph: the Gita in that language, 701 shlokas with audio and
  meaning, Verse Reels, widgets. The rest is as before.
- **Promo text** leads with Verse Reels and widgets. Apple says it does not affect search ranking, so it is
  written for people and can change without a new version.
- **Play short descriptions** name the Gita, audio, meaning, Verse Reels and widgets, and avoid words
  Google discourages there (best, free, new, calls to action).
- **Feature names** match the app in each language (`verseReels` in `app/src/i18n/app-strings.ts`).
- **Lock screen:** on iOS only the Verse of the Day has a Lock Screen widget. On Android it depends on the
  device, so the Play text says so.

## Pushing to the App Store

EAS Metadata does not accept `te-IN`, `ta-IN`, `kn-IN`, `ml-IN`, `bn-BD`, `gu-IN`, `mr-IN` or `pa-IN`
(`bunx eas-cli metadata:lint`, eas-cli 28.4.1). Enter those eight in App Store Connect or through its API.

## Sources

- Apple: [keyword field](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/),
  [search](https://developer.apple.com/app-store/search/),
  [product page](https://developer.apple.com/app-store/product-page/),
  [languages per storefront](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations/)
- Google Play: [listing limits](https://support.google.com/googleplay/android-developer/answer/9859152),
  [metadata policy](https://support.google.com/googleplay/android-developer/answer/9898842),
  [listing best practices](https://support.google.com/googleplay/android-developer/answer/13393723)
- Expo: [EAS Metadata schema](https://docs.expo.dev/eas/metadata/schema/)
- Third party: [100 characters in every language](https://www.ibabbleon.com/copywriter-translator/2013/06/apple-finally-allows-100-characters-of-keywords-in-all-languages-of-the-app-store/),
  [locale limits](https://appsops.store/blog/app-store-metadata-localization-character-limits),
  [cross-localization](https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store)

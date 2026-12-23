import * as Clipboard from "expo-clipboard";
import { Directory, File, Paths } from "expo-file-system";
import { Share, type View } from "react-native";

import { toast } from "@/components/toast";
import { LANGUAGES, t, tf } from "@/i18n";

import { storage } from "./storage";

const SITE = "https://gitasadhana.com";

/**
 * The page on the website for something in the app, so shared links open the same content and
 * show its own preview card. English pages have no language prefix; every other app language
 * has its own folder, and anything else falls back to English.
 */
function sitePage(lang: string, path = "") {
  const prefix = lang !== "en" && LANGUAGES.some((l) => l.code === lang) ? `/${lang}` : "";
  return `${SITE}${prefix}/${path}`;
}

export const siteUrl = {
  home: (lang: string) => sitePage(lang),
  chapter: (lang: string, chapter: number) => sitePage(lang, `chapter/${chapter}/`),
  verse: (lang: string, id: string) => {
    const [chapter, verse] = id.split(".");
    return sitePage(lang, `chapter/${chapter}/verse/${verse}/`);
  },
  wisdom: (lang: string) => sitePage(lang, "wisdom/"),
};

/** Native share sheet; on web uses the Web Share API or copies to the clipboard. */
export async function shareText(message: string, opts: { title?: string; url?: string; copiedLabel?: string } = {}) {
  try {
    if (process.env.EXPO_OS === "web") {
      const nav = globalThis.navigator as Navigator | undefined;
      if (nav?.share) {
        await nav.share({ title: opts.title, text: message, url: opts.url });
        return;
      }
      await Clipboard.setStringAsync(opts.url ? `${message}\n${opts.url}` : message);
      toast.success(opts.copiedLabel ?? t("copiedToClipboard", storage.getString("gita_language") || "en"));
      return;
    }
    await Share.share(
      process.env.EXPO_OS === "ios" && opts.url ? { message, url: opts.url, title: opts.title } : { message: opts.url ? `${message}\n${opts.url}` : message, title: opts.title },
    );
  } catch {
    // Dismissed share sheets reject on some platforms; nothing to report.
  }
}

/** Shares a verse as text with the link to its page. */
export function shareVerseLink(id: string, lang: string, text: string) {
  return shareText(tf("shareVerseMessage", lang, { id, text }), {
    title: `${t("bhagavadGita", lang)} ${id}`,
    url: siteUrl.verse(lang, id),
    copiedLabel: t("linkCopiedToast", lang),
  });
}

/** Browsers share the link instead (its preview card shows the art). */
export const imageSharingSupported = process.env.EXPO_OS !== "web";

/** Android can't attach text to a shared image, so the verse link goes to the clipboard there. */
export const imageShareCopiesLink = process.env.EXPO_OS === "android";

/**
 * Moves a capture to a name worth showing: share sheets and the people receiving the picture
 * see the file name. The folder only ever holds the latest picture.
 */
async function nameVerseImage(path: string, id: string) {
  const folder = new Directory(Paths.cache, "shared-verses");
  if (folder.exists) folder.delete();
  folder.create({ intermediates: true, idempotent: true });
  const image = new File(folder, `Bhagavad-Gita-${id}.jpg`);
  await new File(path.startsWith("file:") ? path : `file://${path}`).move(image);
  return image.uri;
}

/**
 * Renders `view` to a JPEG (a PNG of the art is several times larger) and opens the share sheet
 * with it. The capture and sharing modules are loaded on demand, so a build without them only
 * loses this one feature. Rejects if the image could not be made.
 */
export async function shareVerseImage(view: View, id: string, lang: string) {
  const { captureRef } = await import("react-native-view-shot");
  const path = await captureRef(view, { format: "jpg", quality: 0.9, result: "tmpfile" });
  const uri = await nameVerseImage(path, id);
  const url = siteUrl.verse(lang, id);
  const title = `${t("bhagavadGita", lang)} ${id}`;
  if (imageShareCopiesLink) {
    const { shareAsync } = await import("expo-sharing");
    await Clipboard.setStringAsync(url);
    await shareAsync(uri, { mimeType: "image/jpeg", dialogTitle: title });
    return;
  }
  // iOS shares the picture together with this text, so the link travels with it.
  try {
    await Share.share({ url: uri, message: `${title}\n${url}` });
  } catch {
    // Dismissed.
  }
}

import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { widgetsDirectory } from "expo-widgets";

import { chapterArt } from "@/lib/gita";

import { buildWidgetPayload } from "./data";
import { streakWidget, verseWidget } from "./ios";

/** Bump when the chapter art changes, so widgets pick up the new files. */
const ART_VERSION = 1;

/**
 * Widgets run in their own process and can only read files in the app group's shared
 * folder, so the chapter art for the planned days is copied there once.
 */
async function sharedArt(chapter: number): Promise<string> {
  const source = chapterArt[chapter];
  if (!widgetsDirectory || !source) return "";
  const dest = new File(widgetsDirectory, `chapter-${chapter}-v${ART_VERSION}.jpg`);
  if (!dest.exists) {
    const asset = Asset.fromModule(source);
    await asset.downloadAsync();
    if (!asset.localUri) return "";
    await new File(asset.localUri).copy(dest);
  }
  return dest.uri;
}

/** Hands the coming days to WidgetKit; each widget then moves on by itself at midnight. */
export async function syncWidgets(language: string, streak: number) {
  const payload = await buildWidgetPayload(language, streak);

  const art = new Map<number, string>();
  for (const chapter of new Set(payload.verses.map((v) => v.chapter))) {
    art.set(chapter, await sharedArt(chapter).catch(() => ""));
  }

  verseWidget.updateTimeline(
    payload.verses.map((v) => ({ date: new Date(v.date), props: { ...v, image: art.get(v.chapter) ?? "" } })),
  );
  streakWidget.updateTimeline(payload.streak.map((s) => ({ date: new Date(s.date), props: s })));
}

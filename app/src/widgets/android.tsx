"use no memo";
// Widget trees are plain descriptions that react-native-android-widget turns into
// RemoteViews outside React's renderer, so the React Compiler must leave this file alone.

import {
  FlexWidget,
  ImageWidget,
  OverlapWidget,
  SvgWidget,
  TextWidget,
  type WidgetInfo,
  type WidgetTaskHandler,
} from "react-native-android-widget";

import { chapterArt } from "@/lib/gita";
import { storage } from "@/lib/storage";

import {
  buildWidgetPayload,
  currentEntry,
  loadPayload,
  savePayload,
  type StreakDay,
  type VerseDay,
  type WidgetPayload,
} from "./data";

/** Names must match `widgets[].name` for react-native-android-widget in app.json. */
export const ANDROID_WIDGETS = ["GitaVerse", "GitaStreak", "GitaVerseLock"] as const;
type WidgetName = (typeof ANDROID_WIDGETS)[number];

const RADIUS = 24;
const font = {
  display: "Marcellus_400Regular",
  serif: "EBGaramond_400Regular",
  serifItalic: "EBGaramond_400Regular_Italic",
  serifMedium: "EBGaramond_500Medium",
  devanagari: "NotoSerifDevanagari_500Medium",
};

/** Verse of the Day on the chapter's art (home screen). */
function VerseWidget({ verse, width, height }: { verse: VerseDay; width: number; height: number }) {
  const compact = height < 220;
  return (
    <OverlapWidget
      style={{ width: "match_parent", height: "match_parent", borderRadius: RADIUS, backgroundColor: "#1E1A14" }}
      clickAction="OPEN_URI"
      clickActionData={{ uri: verse.url }}
      accessibilityLabel={`${verse.label}, ${verse.reference}. ${verse.text}`}
    >
      <ImageWidget
        image={chapterArt[verse.chapter]}
        imageWidth={width}
        imageHeight={height}
        resizeMode="cover"
        radius={RADIUS}
        style={{ width: "match_parent", height: "match_parent" }}
      />
      <FlexWidget style={{ width: "match_parent", height: "match_parent", flexDirection: "column" }}>
        <FlexWidget style={{ width: "match_parent", flex: compact ? 1 : 2 }} />
        <FlexWidget
          style={{
            width: "match_parent",
            flex: 3,
            flexDirection: "column",
            justifyContent: "flex-end",
            flexGap: compact ? 2 : 5,
            paddingHorizontal: 18,
            paddingBottom: compact ? 14 : 18,
            borderBottomLeftRadius: RADIUS,
            borderBottomRightRadius: RADIUS,
            // Starts half-dark so the label and Sanskrit at the top of this block stay readable on bright art.
            backgroundGradient: { from: "rgba(12, 9, 6, 0.5)", to: "rgba(12, 9, 6, 0.94)", orientation: "TOP_BOTTOM" },
          }}
        >
          <TextWidget
            text={compact ? verse.reference : `${verse.label} · ${verse.reference}`}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 13, color: "#E3AA58", fontFamily: font.display }}
          />
          <TextWidget
            text={verse.sanskrit}
            maxLines={compact ? 1 : 2}
            truncate="END"
            style={{ fontSize: compact ? 15 : 17, color: "#FFF8EC", fontFamily: font.devanagari, lineHeight: compact ? 24 : 28 }}
          />
          <TextWidget
            text={verse.text}
            maxLines={compact ? 2 : 5}
            truncate="END"
            style={{ fontSize: compact ? 15 : 17, color: "#EADFCC", fontFamily: font.serifItalic, lineHeight: compact ? 20 : 23 }}
          />
        </FlexWidget>
      </FlexWidget>
    </OverlapWidget>
  );
}

/** The verse alone, no box, for the lock screen (Android 16 QPR2 and later). */
function VerseLockWidget({ verse }: { verse: VerseDay }) {
  return (
    <FlexWidget
      style={{ width: "match_parent", height: "match_parent", flexDirection: "column", justifyContent: "center", flexGap: 4, paddingHorizontal: 4 }}
      clickAction="OPEN_URI"
      clickActionData={{ uri: verse.url }}
      accessibilityLabel={`${verse.reference}. ${verse.text}`}
    >
      <TextWidget text={verse.reference} maxLines={1} truncate="END" style={{ fontSize: 13, color: "#E3AA58" }} />
      <TextWidget
        text={verse.text}
        maxLines={4}
        truncate="END"
        style={{ fontSize: 19, color: "#EDE8DE", fontFamily: font.serif, lineHeight: 25 }}
      />
    </FlexWidget>
  );
}

const flameSvg = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 18"><path fill="${color}" d="M8 1c2 3.4 5 5.2 5 9.4a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.4-5 0 1.9.7 3.1 1.9 3.1 0-2.5-.7-5 .7-7.5z"/></svg>`;

/** Sadhana streak: the diya, the day count and the last seven days. */
function StreakWidget({ day }: { day: StreakDay }) {
  const lit = day.count > 0;
  const flame = lit ? "#E3AA58" : "#7A6A52";
  return (
    <FlexWidget
      style={{
        width: "match_parent",
        height: "match_parent",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 16,
        borderRadius: RADIUS,
        backgroundColor: "#2B2418",
      }}
      clickAction="OPEN_URI"
      clickActionData={{ uri: day.url }}
      accessibilityLabel={`${day.count} ${day.caption}`}
    >
      <FlexWidget
        style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: flame, justifyContent: "center", alignItems: "center" }}
      >
        <SvgWidget svg={flameSvg("#2B2418")} style={{ width: 20, height: 22 }} />
      </FlexWidget>
      <FlexWidget style={{ flexDirection: "column", flexGap: 2 }}>
        <TextWidget text={String(day.count)} style={{ fontSize: 34, color: "#F3E7D4", fontFamily: font.display }} />
        <TextWidget text={day.caption} maxLines={2} truncate="END" style={{ fontSize: 13, color: "#CDBB9C" }} />
      </FlexWidget>
      <FlexWidget style={{ width: "match_parent", flexDirection: "row", justifyContent: "space-between" }}>
        {day.days.map((on, i) => (
          <FlexWidget
            key={i}
            style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: on ? flame : "#4A3E2C" }}
          />
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}

/** The widget's tree for the entry whose day has started. */
export function renderFor(name: WidgetName, info: WidgetInfo, payload: WidgetPayload | null) {
  if (name === "GitaStreak") {
    const day = payload && currentEntry(payload.streak);
    return day ? <StreakWidget day={day} /> : <Placeholder />;
  }
  const verse = payload && currentEntry(payload.verses);
  if (!verse) return <Placeholder />;
  if (name === "GitaVerseLock") return <VerseLockWidget verse={verse} />;
  return <VerseWidget verse={verse} width={info.width} height={info.height} />;
}

/** The app's last payload, rebuilt here when it has run out of days or the language changed. */
async function freshPayload(): Promise<WidgetPayload | null> {
  const language = storage.getString("gita_language") || "en";
  const saved = loadPayload();
  const lastDay = saved?.verses.at(-1)?.date ?? 0;
  const today = new Date().setHours(0, 0, 0, 0);
  if (saved && saved.language === language && lastDay > today) return saved;
  try {
    const streak = storage.get<{ streak?: number }>("gita_profile", {}).streak ?? 1;
    const payload = await buildWidgetPayload(language, streak);
    savePayload(payload);
    return payload;
  } catch {
    return saved;
  }
}

/** Runs headless when Android adds, resizes or refreshes one of the widgets. */
export const widgetTaskHandler: WidgetTaskHandler = async ({ widgetInfo, widgetAction, renderWidget }) => {
  if (widgetAction === "WIDGET_DELETED" || widgetAction === "WIDGET_CLICK") return;
  const name = widgetInfo.widgetName as WidgetName;
  if (!ANDROID_WIDGETS.includes(name)) return;
  renderWidget(renderFor(name, widgetInfo, await freshPayload()));
};

/** Before the app has ever run there is nothing to show yet; the app's name invites a tap. */
function Placeholder() {
  return (
    <FlexWidget
      style={{ width: "match_parent", height: "match_parent", justifyContent: "center", alignItems: "center", borderRadius: RADIUS, backgroundColor: "#1E1A14" }}
      clickAction="OPEN_APP"
    >
      <TextWidget text="Gita Sadhana" style={{ fontSize: 18, color: "#F3E7D4", fontFamily: font.display }} />
    </FlexWidget>
  );
}


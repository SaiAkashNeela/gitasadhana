import { pick, t } from "@/i18n";
import { planDaily } from "@/lib/daily";
import { allVerses, getChapter, loadTranslations } from "@/lib/gita";
import { storage } from "@/lib/storage";

/**
 * What the home-screen and lock-screen widgets show, worked out by the app ahead of time:
 * the widgets can't load the Gita themselves, so the app hands them the coming days.
 * Both widget hosts (WidgetKit on iOS, the Android task handler) pick the entry whose day
 * has started.
 */

/** How many days of Verse of the Day the widgets are given. */
export const VERSE_DAYS = 14;
export const WIDGET_PAYLOAD_KEY = "gita_widget_payload";

export type VerseDay = {
  /** Local midnight that starts this entry's day, in ms. */
  date: number;
  id: string;
  chapter: number;
  /** "2.47 · Sankhya Yoga" */
  reference: string;
  label: string;
  sanskrit: string;
  text: string;
  url: string;
};

export type StreakDay = {
  date: number;
  count: number;
  caption: string;
  /** The last seven days, oldest first; the last one is the entry's own day. */
  days: boolean[];
  url: string;
};

export type WidgetPayload = {
  language: string;
  verses: VerseDay[];
  streak: StreakDay[];
};

const DAY_MS = 86_400_000;

function midnight(daysFromToday: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysFromToday).getTime();
}

/** Whole local days from a to b (both local midnights; DST-safe by rounding). */
const daysBetween = (a: number, b: number) => Math.round((b - a) / DAY_MS);

/** The shloka without its speaker line ("… उवाच") or the closing "।।2.47।।" mark. */
export function cleanSanskrit(raw: string) {
  return raw
    .replace(/।।\s*\d+\.\d+\s*।।/g, "।")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/उवाच$/.test(l))
    .join("\n");
}

/** Today's and the coming days' verse (14 days) and the streak, in the reader's language. */
export async function buildWidgetPayload(language: string, streak: number): Promise<WidgetPayload> {
  const [own, en] = await Promise.all([
    loadTranslations(language).catch(() => null),
    loadTranslations("en").catch(() => null),
  ]);
  const label = t("verseOfTheDay", language);

  const verses = planDaily("verse", allVerses, VERSE_DAYS).map(({ item }, i): VerseDay => {
    const row = own?.[item.id] ?? en?.[item.id];
    // The essence is the verse's meaning in a line or two; the plain translation is the fallback.
    const text = row?.[2] || row?.[0] || "";
    const title = pick(getChapter(item.chapter)?.title, language);
    return {
      date: midnight(i),
      id: item.id,
      chapter: item.chapter,
      reference: title ? `${item.id} · ${title}` : item.id,
      label,
      sanskrit: cleanSanskrit(item.sanskrit),
      text,
      url: `gitasadhana://verse/${item.id}`,
    };
  });

  return { language, verses, streak: streakDays(language, streak) };
}

/**
 * The streak counts consecutive days the app is opened (see progress.tsx). Today it is kept;
 * tomorrow it still stands until the day ends; the day after, it has lapsed. One entry for
 * each, so the widget is right without the app.
 */
function streakDays(language: string, streak: number): StreakDay[] {
  const last = storage.getString("gita_last_opened_date");
  const lastDay = last ? new Date(new Date(last).setHours(0, 0, 0, 0)).getTime() : midnight(0);
  const count = Math.max(streak, 1);
  const firstDay = lastDay - (count - 1) * DAY_MS;

  return [0, 1, 2].map((offset) => {
    const day = midnight(offset);
    const since = daysBetween(lastDay, day);
    const days = Array.from({ length: 7 }, (_, k) => {
      const d = day - (6 - k) * DAY_MS;
      return daysBetween(firstDay, d) >= 0 && daysBetween(d, lastDay) >= 0;
    });
    const lapsed = since >= 2;
    return {
      date: day,
      count: lapsed ? 0 : count,
      caption: t(since <= 0 ? "dayStreak" : lapsed ? "widgetLightLampAgain" : "widgetKeepLampLit", language),
      days,
      url: "gitasadhana://journey",
    };
  });
}

/** The entry whose day has started (the latest one at or before now). */
export function currentEntry<T extends { date: number }>(entries: T[], now = Date.now()): T | null {
  let hit: T | null = null;
  for (const e of entries) if (e.date <= now) hit = e;
  return hit ?? entries[0] ?? null;
}

export function savePayload(payload: WidgetPayload) {
  storage.set(WIDGET_PAYLOAD_KEY, payload);
}

export function loadPayload(): WidgetPayload | null {
  return storage.get<WidgetPayload | null>(WIDGET_PAYLOAD_KEY, null);
}

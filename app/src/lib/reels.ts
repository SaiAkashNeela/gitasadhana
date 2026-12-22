import { pickDaily } from "./daily";
import { allVerses, getVerse, normalizeVerseId, versesInChapter, type Verse } from "./gita";

export const REELS_SOUND_KEY = "gita_reels_sound";
export const REELS_HINT_KEY = "gita_reels_hint_seen";

/* ───────────── Order ───────────── */

/** Small seeded generator (mulberry32): the same seed always gives the same sequence. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** All verses in an order that stays the same for the whole calendar day. */
function shuffledForToday(): Verse[] {
  const random = seeded(hash(new Date().toDateString()));
  const out = [...allVerses];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type ReelsOrder = { verses: Verse[]; dailyId: string | null };

/**
 * What the feed plays, in order (it wraps around at the end): the Verse of the Day and then
 * every verse shuffled for the day; `verse` starts somewhere else, and `chapter` keeps to
 * one chapter in reading order.
 */
export function buildReels(params: { verse?: string; chapter?: string }): ReelsOrder {
  const daily = pickDaily("verse", allVerses);
  const dailyId = daily?.id ?? null;
  const wanted = params.verse ? getVerse(normalizeVerseId(params.verse)) : undefined;
  const chapterVerses = params.chapter ? versesInChapter(Number(params.chapter)) : [];

  if (chapterVerses.length > 0) {
    const from = Math.max(0, chapterVerses.findIndex((v) => v.id === wanted?.id));
    return { verses: [...chapterVerses.slice(from), ...chapterVerses.slice(0, from)], dailyId };
  }
  const first = wanted ?? daily;
  const rest = shuffledForToday();
  return { verses: first ? [first, ...rest.filter((v) => v.id !== first.id)] : rest, dailyId };
}

/* ───────────── Fitting a verse to a page ───────────── */

/** The Sanskrit without its closing verse number ("।।2.47।।"): the reference is right above it. */
export function sanskritOf(verse: Verse) {
  return verse.sanskrit.replace(/।।\s*[\d.]+\s*।।\s*$/, "।।");
}

export const LINE = { sanskrit: 1.62, transliteration: 1.4, text: 1.45 } as const;

/** Rough width of a string in ems. Counts Indic vowel signs by how much room they take. */
function emWidth(text: string, latin: number, indic: number) {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x0900 || c > 0x0d7f) {
      w += c === 0x20 ? 0.26 : latin;
      continue;
    }
    // Every Indic block shares one layout: the offset says what kind of sign it is.
    const o = c & 0x7f;
    if (o === 0x3e || o === 0x3f || o === 0x40 || (o >= 0x46 && o <= 0x4c)) w += indic * 0.4;
    else if (o <= 0x03 || o === 0x3c || (o >= 0x41 && o <= 0x45) || o === 0x4d || (o >= 0x51 && o <= 0x57)) w += 0;
    else w += indic;
  }
  return w;
}

function countLines(text: string, size: number, width: number, latin: number, indic: number) {
  return text.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil((emWidth(line, latin, indic) * size * 1.04) / width)), 0);
}

export type VerseFit = {
  sanskritSize: number;
  transliterationSize: number;
  textSize: number;
  /** 0 hides the transliteration. */
  transliterationLines: number;
  textLines: number;
};

/**
 * Picks type sizes so a verse fits `height`: shrinks everything a little first, then drops
 * the transliteration, and only then cuts the translation short.
 */
export function fitVerse({
  sanskrit,
  transliteration,
  text,
  width,
  height,
  base,
  gap,
  scales = [1, 0.93, 0.86, 0.79, 0.72, 0.65],
  smallest = 13,
}: {
  sanskrit: string;
  transliteration: string;
  text: string;
  width: number;
  height: number;
  /** Size of the translation, in points as they appear on screen. */
  base: number;
  /** Space between the three blocks. */
  gap: number;
  scales?: number[];
  smallest?: number;
}): VerseFit {
  let last: VerseFit | null = null;
  for (const withTransliteration of transliteration ? [true, false] : [false]) {
    for (const scale of scales) {
      // Large text may shrink further than the default size, never below what is easy to read.
      if (last && base * scale < smallest) continue;
      const sanskritSize = base * 1.16 * scale;
      const transliterationSize = base * 0.86 * scale;
      const textSize = base * scale;
      const transliterationLines = withTransliteration ? countLines(transliteration, transliterationSize, width, 0.43, 0.7) : 0;
      const used =
        countLines(sanskrit, sanskritSize, width, 0.45, 0.62) * sanskritSize * LINE.sanskrit +
        gap +
        (withTransliteration ? transliterationLines * transliterationSize * LINE.transliteration + gap : 0);
      const textLines = Math.floor((height - used) / (textSize * LINE.text));
      last = { sanskritSize, transliterationSize, textSize, transliterationLines, textLines: Math.max(2, textLines) };
      if (countLines(text, textSize, width, 0.44, 0.74) <= textLines) return last;
    }
  }
  return last!;
}

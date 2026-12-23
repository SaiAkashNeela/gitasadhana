import { LinearGradient } from "expo-linear-gradient";
import type { Ref } from "react";
import { Image, Text, View } from "react-native";

import { t } from "@/i18n";
import { art, chapterArt, type Verse } from "@/lib/gita";
import { fitVerse, LINE, sanskritOf } from "@/lib/reels";
import { fonts, palettes } from "@/theme";

const gold = palettes.dark.flame;
const ink = palettes.dark.background;

/**
 * A verse as a 9:16 picture for stories and chats. Everything scales with `width`, so the
 * image looks the same from every phone. It uses React Native's own Image and unscaled
 * text because it exists to be captured, not browsed.
 */
export function VerseImage({
  ref,
  verse,
  text,
  language,
  width,
  onReady,
}: {
  ref?: Ref<View>;
  verse: Verse;
  text: string;
  language: string;
  width: number;
  /** The art has loaded: the card can be captured. */
  onReady?: () => void;
}) {
  const u = width / 360;
  const height = 640 * u;
  const side = 30 * u;
  const artHeight = 372 * u;
  const fit = fitVerse({
    sanskrit: sanskritOf(verse),
    transliteration: "",
    text,
    width: width - side * 2,
    height: 330 * u,
    base: 18.5 * u,
    gap: 14 * u,
    scales: [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.53],
    smallest: 0,
  });

  return (
    <View ref={ref} collapsable={false} style={{ width, height, backgroundColor: ink, overflow: "hidden" }}>
      <Image source={chapterArt[verse.chapter]} fadeDuration={0} resizeMode="cover" onLoad={onReady} style={{ position: "absolute", top: 0, left: 0, width, height: artHeight }} />
      <LinearGradient
        colors={["rgba(15,18,27,0.30)", "rgba(15,18,27,0)", "rgba(15,18,27,0.55)", ink]}
        locations={[0, 0.3, 0.68, 1]}
        style={{ position: "absolute", top: 0, left: 0, width, height: artHeight + 1 }}
      />

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: side, paddingTop: 70 * u, paddingBottom: 74 * u, alignItems: "center", gap: 14 * u }}>
        {/* Rises with the words, so long verses stay readable over the art. */}
        <LinearGradient
          colors={["rgba(15,18,27,0)", "rgba(15,18,27,0.62)", "rgba(15,18,27,0.80)"]}
          locations={[0, 0.2, 1]}
          style={{ position: "absolute", inset: 0 }}
        />
        <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 16 * u, lineHeight: 22 * u, letterSpacing: 0.4 * u, color: gold, textAlign: "center" }}>
          {t("bhagavadGita", language)} {verse.id}
        </Text>
        <Text
          allowFontScaling={false}
          style={{ fontFamily: fonts.devanagariMedium, fontSize: fit.sanskritSize, lineHeight: fit.sanskritSize * LINE.sanskrit, color: "#FFFFFF", textAlign: "center" }}
        >
          {sanskritOf(verse)}
        </Text>
        <View style={{ width: 40 * u, height: u, backgroundColor: gold, opacity: 0.6 }} />
        <Text
          allowFontScaling={false}
          numberOfLines={fit.textLines}
          style={{ fontFamily: fonts.serif, fontSize: fit.textSize, lineHeight: fit.textSize * LINE.text, color: "rgba(255,255,255,0.92)", textAlign: "center" }}
        >
          {text}
        </Text>
      </View>

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 26 * u, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 * u }}>
        <Image source={art.emblem} fadeDuration={0} style={{ width: 22 * u, height: 22 * u, borderRadius: 11 * u }} />
        <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 12 * u, lineHeight: 18 * u, color: "rgba(255,255,255,0.78)" }}>
          Gita Sadhana · gitasadhana.com
        </Text>
      </View>
    </View>
  );
}

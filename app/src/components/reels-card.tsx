import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { t } from "@/i18n";
import { chapterArt } from "@/lib/gita";
import { useProgress } from "@/providers/progress";
import { fonts, palettes, radius, spacing } from "@/theme";

import { Icon } from "./icon";
import { Text } from "./text";

const STACK = [6, 11, 2];

/** The way into Verse Reels from Home: a small stack of verse pages with a play mark. */
export function ReelsCard() {
  const { language } = useProgress();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("verseReels", language)}. ${t("verseReelsSub", language)}`}
      onPress={() => router.push("/reels")}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.lg,
        minHeight: 124,
        paddingLeft: spacing.xl,
        paddingRight: spacing.lg,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        overflow: "hidden",
        backgroundColor: palettes.dark.surfaceRaised,
        opacity: pressed ? 0.94 : 1,
      })}
    >
      <LinearGradient
        colors={["rgba(227,170,88,0)", "rgba(227,170,88,0.20)"]}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: "absolute", inset: 0 }}
      />
      <View style={{ flex: 1, gap: spacing.xs, paddingVertical: spacing.lg }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 28, color: "#FFFFFF" }}>{t("verseReels", language)}</Text>
        <Text variant="footnote" style={{ color: "rgba(255,255,255,0.76)" }}>
          {t("verseReelsSub", language)}
        </Text>
      </View>

      <View style={{ width: 118, height: 124 }}>
        {STACK.map((chapter, i) => {
          const front = i === STACK.length - 1;
          return (
            <View
              key={chapter}
              style={{
                position: "absolute",
                top: front ? 12 : 20,
                left: front ? 31 : i === 0 ? 2 : 62,
                width: front ? 58 : 50,
                height: front ? 100 : 86,
                borderRadius: radius.md,
                borderCurve: "continuous",
                overflow: "hidden",
                opacity: front ? 1 : 0.7,
                borderWidth: front ? 1.5 : 0,
                borderColor: "rgba(255,255,255,0.85)",
                transform: [{ rotate: front ? "0deg" : i === 0 ? "-7deg" : "7deg" }],
              }}
            >
              <Image source={chapterArt[chapter]} style={{ flex: 1 }} contentFit="cover" />
            </View>
          );
        })}
        <View
          style={{
            position: "absolute",
            top: 44,
            left: 42,
            width: 36,
            height: 36,
            borderRadius: 18,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(10,12,20,0.62)",
          }}
        >
          <Icon name="play" size={16} color="#FFFFFF" style={{ marginLeft: 2 }} />
        </View>
      </View>
    </Pressable>
  );
}

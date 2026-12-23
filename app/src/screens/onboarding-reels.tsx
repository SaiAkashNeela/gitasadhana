import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { OmRule } from "@/components/ornament";
import { Text } from "@/components/text";
import { t } from "@/i18n";
import { art, chapterArt, getVerse, useTranslations } from "@/lib/gita";
import { markOnboardingCompleted } from "@/lib/reminders-config";
import { useProgress } from "@/providers/progress";
import { useTheme } from "@/providers/theme";
import { fonts, gutter, palettes, spacing } from "@/theme";

import { OverlayPill, PageDots, PILL_HEIGHT } from "./onboarding";

export function OnboardingReelsScreen() {
  const { colors } = useTheme();
  const { language } = useProgress();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const headerHeight = height * 0.52;

  const finish = () => {
    markOnboardingCompleted();
    router.replace("/language?from=onboarding");
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ height: headerHeight, overflow: "hidden" }}>
        <Image source={art.reelsBackdrop} style={{ position: "absolute", inset: 0 }} contentFit="cover" accessible={false} />
        <View style={{ position: "absolute", inset: 0, backgroundColor: "rgba(15,18,27,0.34)" }} />
        <PhonePreview language={language} height={headerHeight * 1.02} top={insets.top + spacing.sm + PILL_HEIGHT + spacing.md} />
        <LinearGradient
          colors={["transparent", colors.background]}
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 120 }}
        />
        <View
          style={{
            position: "absolute",
            top: insets.top + spacing.sm,
            left: gutter,
            right: gutter,
            flexDirection: "row",
            justifyContent: "space-between",
          }}
        >
          <OverlayPill label={t("back", language)} onPress={() => (router.canGoBack() ? router.back() : router.replace("/welcome"))} />
          <OverlayPill label={t("skip", language)} onPress={() => finish()} />
        </View>
      </View>

      <View style={{ flex: 1, paddingHorizontal: gutter, alignItems: "center", justifyContent: "center", gap: height < 720 ? spacing.sm : spacing.lg }}>
        <OmRule />
        <Text variant="title" center accessibilityRole="header">
          {t("onboardingReelsTitle", language)}
        </Text>
        <Text variant="callout" tone="soft" center style={{ maxWidth: 340 }}>
          {t("onboardingReelsBody", language)}
        </Text>
      </View>

      <View style={{ paddingHorizontal: gutter, paddingBottom: insets.bottom + spacing.lg, gap: spacing.lg, width: "100%", maxWidth: 520, alignSelf: "center" }}>
        <View style={{ gap: spacing.sm }}>
          <Button title={t("continueBtn", language)} onPress={() => router.push("/onboarding")} />
          <Button variant="ghost" size="sm" icon="play" title={t("tryIt", language)} onPress={() => router.push("/reels")} />
        </View>
        <PageDots index={1} />
      </View>
    </View>
  );
}

/* ───────────── The moving preview ───────────── */

const VERSES = ["2.47", "6.5", "11.32"];
/** The first verse again at the end, so the loop has no seam. */
const REEL = [...VERSES, VERSES[0]];
/** Then it rests on the first verse: motion that never ends drains the battery and keeps UI automation waiting. */
const LOOPS = 3;
const STEP_MS = 3000;
/** Each verse rests for this share of its step, then the swipe happens. */
const REST = 0.76;
const LIKED = 1;
/** Room around the phone in the shadow picture. */
const SHADOW = 64;

const gold = palettes.dark.flame;

/** How far the current swipe has gone, 0 to 1, for a position within one step. */
function swipe(fraction: number) {
  "worklet";
  const x = Math.max(0, (fraction - REST) / (1 - REST));
  return 1 - Math.pow(1 - x, 3);
}

function PhonePreview({ language, height, top }: { language: string; height: number; top: number }) {
  const reduced = useReducedMotion();
  const tr = useTranslations(language);
  // One clock drives everything: whole numbers are verses, fractions the time spent on one.
  const clock = useSharedValue(0);

  // Plays again each time the slide comes back into view.
  useFocusEffect(
    useCallback(() => {
      if (reduced) return;
      clock.set(0);
      clock.set(withRepeat(withTiming(VERSES.length, { duration: STEP_MS * VERSES.length, easing: Easing.linear }), LOOPS));
      return () => cancelAnimation(clock);
    }, [reduced, clock]),
  );

  const frameHeight = height - top;
  const frameWidth = Math.min(frameHeight * 0.66, 250);
  const bezel = 5;
  const width = frameWidth - bezel * 2;
  const pageHeight = frameHeight - bezel;
  const u = width / 200;

  const reel = useAnimatedStyle(() => {
    const now = clock.get();
    const at = Math.floor(now);
    return { transform: [{ translateY: -(at + swipe(now - at)) * pageHeight }] };
  });
  const finger = useAnimatedStyle(() => {
    const f = clock.get() % 1;
    return {
      opacity: interpolate(f, [REST - 0.14, REST - 0.06, 0.9, 0.98], [0, 0.85, 0.85, 0], "clamp"),
      transform: [{ translateY: -swipe(f) * pageHeight * 0.34 }, { scale: interpolate(f, [REST - 0.14, REST - 0.04], [1.35, 1], "clamp") }],
    };
  });

  return (
    <>
      {/* The phone's soft shadow is a small picture scaled up, not a live blur, which weak GPUs struggle with. */}
      <Image
        source={art.phoneShadow}
        accessible={false}
        contentFit="fill"
        style={{
          position: "absolute",
          top: top + 18 - SHADOW,
          alignSelf: "center",
          width: frameWidth + SHADOW * 2,
          height: frameHeight + 40 + SHADOW * 2,
        }}
      />
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        style={{
          position: "absolute",
          top,
          alignSelf: "center",
          width: frameWidth,
          height: frameHeight + 40,
          padding: bezel,
          borderRadius: 34 * u,
          borderCurve: "continuous",
          backgroundColor: "#05060A",
          boxShadow: "0 0 0 1px rgba(255,255,255,0.16)",
        }}
      >
        <View style={{ width, height: pageHeight, borderRadius: 29 * u, borderCurve: "continuous", overflow: "hidden", backgroundColor: palettes.dark.background }}>
          <Animated.View style={reel}>
            {REEL.map((id, i) => (
              <MiniReel key={i} id={id} at={i} clock={clock} text={tr.get(id)?.simple ?? ""} language={language} width={width} height={pageHeight} u={u} />
            ))}
          </Animated.View>
          {reduced ? null : (
            <Animated.View
              style={[
                {
                  position: "absolute",
                  left: width * 0.5 - 15 * u,
                  top: pageHeight * 0.6,
                  width: 30 * u,
                  height: 30 * u,
                  borderRadius: 15 * u,
                  backgroundColor: "rgba(255,255,255,0.45)",
                  borderWidth: 1.5,
                  borderColor: "rgba(255,255,255,0.9)",
                },
                finger,
              ]}
            />
          )}
        </View>
      </View>
    </>
  );
}

function MiniReel({
  id,
  at,
  clock,
  text,
  language,
  width,
  height,
  u,
}: {
  id: string;
  at: number;
  clock: SharedValue<number>;
  text: string;
  language: string;
  width: number;
  height: number;
  u: number;
}) {
  const verse = getVerse(id)!;
  const column = width - 24 * u;
  // Where the words start. They keep their height on every phone, so on short ones they sit higher.
  const words = 74 + 120 * u;
  const shade = 1 - words / height;

  const bar = useAnimatedStyle(() => ({
    transform: [{ translateX: (Math.min(1, Math.max(0.04, (clock.get() - at) / REST)) - 1) * column }],
  }));
  // The second verse gets liked, the way a double-tap does it.
  const heart = useAnimatedStyle(() => {
    const f = clock.get() - at;
    return {
      opacity: at === LIKED ? interpolate(f, [0.26, 0.3, 0.5, 0.58], [0, 1, 1, 0], "clamp") : 0,
      transform: [{ scale: interpolate(f, [0.26, 0.34, 0.39], [0.4, 1.15, 1], "clamp") }],
    };
  });
  const liked = useAnimatedStyle(() => ({ opacity: at === LIKED && clock.get() - at > 0.3 ? 1 : 0 }));

  return (
    <View style={{ width, height, overflow: "hidden" }}>
      <Image source={chapterArt[verse.chapter]} style={{ position: "absolute", inset: 0 }} contentFit="cover" />
      <LinearGradient
        colors={["rgba(10,12,20,0.25)", "rgba(10,12,20,0.05)", "rgba(10,12,20,0.66)", "rgba(10,12,20,0.92)"]}
        locations={[0, shade * 0.45, shade, 1]}
        style={{ position: "absolute", inset: 0 }}
      />
      {/* Centred in the space above the words. */}
      <Animated.View style={[{ position: "absolute", top: 0, bottom: words, left: 0, right: 0, alignItems: "center", justifyContent: "center" }, heart]}>
        <Icon name="heartFill" size={62 * u} color={gold} />
      </Animated.View>

      {/* Kept clear of the fade at the bottom of the header. */}
      <View style={{ position: "absolute", left: 12 * u, right: 12 * u, bottom: 74, gap: 10 * u }}>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 * u }}>
          <View style={{ flex: 1, gap: 5 * u }}>
            <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 11 * u, lineHeight: 16 * u, color: gold }}>
              {t("bhagavadGita", language)} {id}
            </Text>
            <Text allowFontScaling={false} numberOfLines={2} style={{ fontFamily: fonts.devanagariMedium, fontSize: 11.5 * u, lineHeight: 19 * u, color: "#FFFFFF" }}>
              {verse.sanskrit.split("\n")[0]}
            </Text>
            <Text allowFontScaling={false} numberOfLines={3} style={{ fontFamily: fonts.serif, fontSize: 10.5 * u, lineHeight: 15 * u, color: "rgba(255,255,255,0.86)" }}>
              {text}
            </Text>
          </View>
          <View style={{ gap: 7 * u }}>
            <MiniButton u={u}>
              <Icon name="heart" size={13 * u} color="#FFFFFF" />
              <Animated.View style={[{ position: "absolute" }, liked]}>
                <Icon name="heartFill" size={13 * u} color={gold} />
              </Animated.View>
            </MiniButton>
            <MiniButton u={u}>
              <Icon name="bookmark" size={13 * u} color="#FFFFFF" />
            </MiniButton>
            <MiniButton u={u}>
              <Icon name="share" size={13 * u} color="#FFFFFF" />
            </MiniButton>
          </View>
        </View>
        <View style={{ width: column, height: 2, borderRadius: 1, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.25)" }}>
          <Animated.View style={[{ width: column, height: 2, backgroundColor: gold }, bar]} />
        </View>
      </View>
    </View>
  );
}

function MiniButton({ u, children }: { u: number; children: React.ReactNode }) {
  return (
    <View style={{ width: 25 * u, height: 25 * u, borderRadius: 13 * u, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(10,12,20,0.45)" }}>
      {children}
    </View>
  );
}

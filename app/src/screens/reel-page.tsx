import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type RefObject } from "react";
import { ActivityIndicator, Pressable, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "@/components/icon";
import { Text } from "@/components/text";
import { t } from "@/i18n";
import { chapterArt, type Verse } from "@/lib/gita";
import { tap } from "@/lib/haptics";
import { fitVerse, LINE, sanskritOf } from "@/lib/reels";
import { fonts, gutter, layout, motion, palettes, radius, spacing } from "@/theme";

const RAIL = 48;
/** How far the shade behind the words reaches above them. */
const SHADE = 110;
/** Pages are always dark: white and flame gold over the chapter art. */
const gold = palettes.dark.flame;
const textShadow = { textShadowColor: "rgba(5,6,10,0.55)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 };
const MAX_FONT_SCALE = 1.3;

export type ReelPageProps = {
  verse: Verse;
  /** null while the translations load. */
  text: string | null;
  loadError: boolean;
  onRetry: () => void;
  language: string;
  fontSize: number;
  size: { width: number; height: number };
  active: boolean;
  isDaily: boolean;
  liked: boolean;
  saved: boolean;
  soundOn: boolean;
  playing: boolean;
  loading: boolean;
  paused: boolean;
  progress: SharedValue<number>;
  surfaceRef?: RefObject<View | null>;
  onTap: () => void;
  onLike: () => void;
  onToggleLike: () => void;
  onToggleSave: () => void;
  onShare: () => void;
  onOpen: () => void;
  onToggleSound: () => void;
  onStep: (step: 1 | -1) => void;
};

export function ReelPage({
  verse,
  text,
  loadError,
  onRetry,
  language,
  fontSize,
  size,
  active,
  isDaily,
  liked,
  saved,
  soundOn,
  playing,
  loading,
  paused,
  progress,
  surfaceRef,
  onTap,
  onLike,
  onToggleLike,
  onToggleSave,
  onShare,
  onOpen,
  onToggleSound,
  onStep,
}: ReelPageProps) {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);

  const reference = `${t("bhagavadGita", language)} ${verse.id}`;
  const bottom = Math.max(insets.bottom, spacing.md) + spacing.md;
  const column = Math.min(size.width - gutter * 2, layout.maxWidth);
  const textWidth = column - RAIL - spacing.lg;
  // The words keep to the lower part of the page so the art stays visible above them.
  const room = size.height - insets.top - 64 - bottom;
  const tablet = Math.min(size.width, size.height) >= 700 ? 1.25 : 1;
  const fit = fitVerse({
    sanskrit: sanskritOf(verse),
    transliteration: verse.transliteration,
    text: text ?? "",
    width: textWidth,
    height: Math.min(room, Math.max(size.height * 0.62, 380)) - 76,
    base: (fontSize + 1) * tablet * Math.min(fontScale, MAX_FONT_SCALE),
    gap: spacing.md,
  });
  // The art is square: keeping it to the upper part of tall pages shows more of the scene,
  // and sharper, than stretching it behind the words.
  const artHeight = size.width > size.height ? size.height : Math.round(size.height * 0.72);
  // The sizes above already include the system text size.
  const fixed = { allowFontScaling: false } as const;

  const like = (x: number, y: number) => {
    onLike();
    setBursts((prev) => [...prev.slice(-3), { id: (prev.at(-1)?.id ?? 0) + 1, x, y }]);
  };

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDelay(240)
    .runOnJS(true)
    .onEnd((e, success) => {
      if (success) like(e.x, e.y);
    });
  const singleTap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((_e, success) => {
      if (success) onTap();
    });

  return (
    <View
      style={{ width: size.width, height: size.height, overflow: "hidden", backgroundColor: palettes.dark.background }}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      aria-hidden={!active}
    >
      <Image source={chapterArt[verse.chapter]} style={{ position: "absolute", top: 0, left: 0, width: size.width, height: artHeight }} contentFit="cover" contentPosition="top" accessible={false} />
      <LinearGradient
        colors={["rgba(15,18,27,0)", palettes.dark.background]}
        style={{ position: "absolute", left: 0, right: 0, top: artHeight * 0.55, height: artHeight * 0.45 + 1 }}
      />
      <LinearGradient
        colors={["rgba(15,18,27,0.50)", "rgba(15,18,27,0.05)", "rgba(15,18,27,0.10)", "rgba(15,18,27,0.40)", "rgba(15,18,27,0.70)"]}
        locations={[0, 0.18, 0.4, 0.62, 1]}
        style={{ position: "absolute", inset: 0 }}
      />

      <GestureDetector gesture={Gesture.Exclusive(doubleTap, singleTap)} touchAction="pan-y">
        <View
          ref={surfaceRef}
          collapsable={false}
          accessible
          accessibilityLabel={`${reference}. ${text ?? ""}`}
          accessibilityHint={soundOn ? t(playing ? "pause" : "play", language) : undefined}
          accessibilityActions={[
            { name: "activate" },
            { name: "next", label: t("nextVerse", language) },
            { name: "previous", label: t("previousVerse", language) },
          ]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === "next") onStep(1);
            else if (e.nativeEvent.actionName === "previous") onStep(-1);
            else onTap();
          }}
          style={{ position: "absolute", inset: 0 }}
        />
      </GestureDetector>

      {paused && active ? (
        <Animated.View
          entering={FadeIn.duration(motion.fast)}
          exiting={FadeOut.duration(motion.fast)}
          style={{ pointerEvents: "none", position: "absolute", left: 0, right: 0, top: size.height * 0.26, alignItems: "center" }}
        >
          <View style={{ width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(10,12,20,0.5)" }}>
            <Icon name="play" size={34} color="#FFFFFF" style={{ marginLeft: 4 }} />
          </View>
        </Animated.View>
      ) : null}

      <View
        style={{
          pointerEvents: "box-none",
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingTop: SHADE,
          paddingBottom: bottom,
          alignItems: "center",
        }}
      >
        {/* Rises with the words, so long verses stay readable over bright art. */}
        <LinearGradient
          colors={["rgba(15,18,27,0)", "rgba(15,18,27,0.68)", "rgba(15,18,27,0.80)"]}
          locations={[0, 0.2, 1]}
          style={{ pointerEvents: "none", position: "absolute", inset: 0 }}
        />
        <View style={{ pointerEvents: "box-none", width: column, flexDirection: "row", alignItems: "flex-end", gap: spacing.lg }}>
          <View style={{ flex: 1, gap: spacing.md, pointerEvents: "box-none" }}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              aria-hidden
              style={{ pointerEvents: "none", gap: spacing.md, maxHeight: room - 44, overflow: "hidden", justifyContent: "flex-end" }}
            >
              <View style={{ gap: spacing.xs }}>
                {isDaily ? (
                  <Text variant="overline" {...fixed} style={{ color: "rgba(255,255,255,0.86)", ...textShadow }}>
                    {t("verseOfTheDay", language)}
                  </Text>
                ) : null}
                <Text {...fixed} numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 17 * tablet, lineHeight: 24 * tablet, color: gold, ...textShadow }}>
                  {reference}
                </Text>
              </View>
              <Text
                {...fixed}
                style={{
                  fontFamily: fonts.devanagariMedium,
                  fontSize: fit.sanskritSize,
                  lineHeight: fit.sanskritSize * LINE.sanskrit,
                  color: "#FFFFFF",
                  ...textShadow,
                }}
              >
                {sanskritOf(verse)}
              </Text>
              {fit.transliterationLines > 0 ? (
                <Text
                  {...fixed}
                  numberOfLines={fit.transliterationLines + 1}
                  style={{
                    fontFamily: fonts.serifItalic,
                    fontSize: fit.transliterationSize,
                    lineHeight: fit.transliterationSize * LINE.transliteration,
                    color: "rgba(255,255,255,0.74)",
                    ...textShadow,
                  }}
                >
                  {verse.transliteration}
                </Text>
              ) : null}
              {text ? (
                <Text
                  {...fixed}
                  numberOfLines={fit.textLines}
                  style={{ fontFamily: fonts.serif, fontSize: fit.textSize, lineHeight: fit.textSize * LINE.text, color: "rgba(255,255,255,0.95)", ...textShadow }}
                >
                  {text}
                </Text>
              ) : loadError ? null : (
                <ActivityIndicator color="#FFFFFF" style={{ alignSelf: "flex-start" }} />
              )}
            </View>
            <TextButton
              label={text === null && loadError ? `${t("translationLoadFailed", language)} ${t("retry", language)}` : t("readFullVerse", language)}
              onPress={text === null && loadError ? onRetry : onOpen}
            />
          </View>

          <View style={{ width: RAIL, gap: spacing.md, alignItems: "center" }}>
            <RailButton
              icon={liked ? "heartFill" : "heart"}
              color={liked ? gold : undefined}
              label={t("favoriteLabel", language)}
              selected={liked}
              onPress={onToggleLike}
            />
            <RailButton
              icon={saved ? "bookmarkFill" : "bookmark"}
              color={saved ? gold : undefined}
              label={t("bookmarkLabel", language)}
              selected={saved}
              onPress={onToggleSave}
            />
            <RailButton icon="share" label={t("share", language)} onPress={onShare} />
            <RailButton icon="book" label={t("openVerse", language)} onPress={onOpen} />
            <RailButton
              icon={soundOn ? "speaker" : "speakerOff"}
              label={t("reelsSound", language)}
              selected={soundOn}
              busy={active && loading}
              onPress={onToggleSound}
            />
          </View>
        </View>
      </View>

      {bursts.map((b) => (
        <HeartBurst key={b.id} x={b.x} y={b.y} onDone={() => setBursts((prev) => prev.filter((p) => p.id !== b.id))} />
      ))}

      {active && soundOn ? (
        <ProgressLine progress={progress} width={column} bottom={Math.max(insets.bottom, spacing.md) - 2} />
      ) : null}
    </View>
  );
}

function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={10}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: spacing.xs, minHeight: 24, opacity: pressed ? 0.6 : 1 })}
    >
      <Text variant="footnote" maxFontSizeMultiplier={MAX_FONT_SCALE} style={{ color: gold, fontWeight: "600", flexShrink: 1, ...textShadow }}>
        {label}
      </Text>
      <Icon name="chevronRight" size={12} color={gold} />
    </Pressable>
  );
}

function RailButton({
  icon,
  label,
  color = "#FFFFFF",
  selected,
  busy,
  onPress,
}: {
  icon: IconName;
  label: string;
  color?: string;
  selected?: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, busy }}
      hitSlop={spacing.xs}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({
        width: RAIL,
        height: RAIL,
        borderRadius: RAIL / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? "rgba(10,12,20,0.7)" : "rgba(10,12,20,0.42)",
      })}
    >
      {busy ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Icon name={icon} size={24} color={color} />}
    </Pressable>
  );
}

function ProgressLine({ progress, width, bottom }: { progress: SharedValue<number>; width: number; bottom: number }) {
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (progress.get() - 1) * width }] }));
  return (
    <View
      style={{
        pointerEvents: "none",
        position: "absolute",
        bottom,
        alignSelf: "center",
        width,
        height: 2.5,
        borderRadius: 2,
        overflow: "hidden",
        backgroundColor: "rgba(255,255,255,0.22)",
      }}
    >
      <Animated.View style={[{ width, height: "100%", backgroundColor: gold }, fill]} />
    </View>
  );
}

const HEART = 104;

function HeartBurst({ x, y, onDone }: { x: number; y: number; onDone: () => void }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(reduced ? 1 : 0.3);
  const opacity = useSharedValue(reduced ? 0 : 1);
  const lift = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      opacity.set(withSequence(withTiming(1, { duration: motion.base }), withDelay(400, withTiming(0, { duration: motion.base }))));
    } else {
      scale.set(withSpring(1, { damping: 9, stiffness: 190 }));
      lift.set(withDelay(480, withTiming(-70, { duration: 360, easing: Easing.in(Easing.quad) })));
      opacity.set(withDelay(520, withTiming(0, { duration: 300 })));
    }
    const id = setTimeout(onDone, 1100);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: lift.get() }, { scale: scale.get() }],
  }));
  return (
    <Animated.View style={[{ pointerEvents: "none", position: "absolute", left: x - HEART / 2, top: y - HEART / 2 }, style]}>
      <Icon name="heartFill" size={HEART} color={gold} />
    </Animated.View>
  );
}

const HINT_BOUNCES = 3;

/** First visit only: how to get to the next verse. Goes away with the first swipe. */
export function SwipeHint({ language, top }: { language: string; top: number }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);

  // A few bounces, then still: endless motion drains the battery and keeps UI automation waiting.
  useEffect(() => {
    if (reduced) return;
    y.set(withRepeat(withSequence(withTiming(-4, { duration: 620, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 620, easing: Easing.in(Easing.quad) })), HINT_BOUNCES));
  }, [reduced, y]);

  const bounce = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View
      entering={FadeIn.delay(600).duration(motion.slow)}
      exiting={FadeOut.duration(motion.base)}
      style={{ pointerEvents: "none", position: "absolute", left: gutter, right: gutter, top, alignItems: "center" }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          paddingVertical: spacing.sm + 2,
          paddingLeft: spacing.md,
          paddingRight: spacing.lg,
          borderRadius: radius.full,
          backgroundColor: "rgba(10,12,20,0.62)",
        }}
      >
        <Animated.View style={bounce}>
          <Icon name="chevronUp" size={20} color={gold} weight="bold" />
        </Animated.View>
        <Text variant="footnote" tone="light" maxFontSizeMultiplier={MAX_FONT_SCALE} style={{ fontWeight: "600", flexShrink: 1 }}>
          {t("reelsSwipeHint", language)}
        </Text>
      </View>
    </Animated.View>
  );
}

import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  AppState,
  FlatList,
  Pressable,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/icon";
import { ShareVerseSheet } from "@/components/share-verse-sheet";
import { toast } from "@/components/toast";
import { useReelAudio } from "@/hooks/use-reel-audio";
import { t } from "@/i18n";
import { useTranslations } from "@/lib/gita";
import { tap } from "@/lib/haptics";
import { buildReels, REELS_HINT_KEY } from "@/lib/reels";
import { imageSharingSupported, shareVerseLink } from "@/lib/share";
import { useStored } from "@/lib/storage";
import { useProgress } from "@/providers/progress";
import { palettes, spacing } from "@/theme";

import { ReelPage, SwipeHint } from "./reel-page";

/** Staying this long on a verse counts as reading it. */
const DWELL_MS = 6000;

function useAppInForeground() {
  const [foreground, setForeground] = useState(AppState.currentState !== "background");
  useEffect(() => {
    // "inactive" (Control Centre, a share sheet) still shows the reel, so it keeps playing.
    const sub = AppState.addEventListener("change", (state) => setForeground(state !== "background"));
    return () => sub.remove();
  }, []);
  return foreground;
}

export function ReelsScreen() {
  const { verse, chapter } = useLocalSearchParams<{ verse?: string; chapter?: string }>();
  // A link to another verse while the feed is open starts a new feed.
  return <Feed key={`${verse ?? ""}/${chapter ?? ""}`} verse={verse} chapter={chapter} />;
}

function Feed({ verse, chapter }: { verse?: string; chapter?: string }) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const foreground = useAppInForeground();
  const { language, fontSize, isFavorite, toggleFavorite, isBookmarked, addBookmark, removeBookmark, addHistory, markCompleted } = useProgress();
  const tr = useTranslations(language);

  const [{ verses, dailyId }] = useState(() => buildReels({ verse, chapter }));
  // The feed wraps around: every trip through the verses adds another round of pages.
  const [rounds, setRounds] = useState(1);
  const pages = Array.from({ length: verses.length * rounds }, (_, i) => i);
  const verseAt = (i: number) => verses[i % verses.length];

  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [hintSeen, setHintSeen] = useStored(REELS_HINT_KEY, false);
  const [hintHidden, setHintHidden] = useState(false);
  const [sharing, setSharing] = useState<string | null>(null);

  const list = useRef<FlatList<number>>(null);
  const surface = useRef<View>(null);
  const resizing = useRef(false);
  const stepped = useRef(false);
  const recorded = useRef(-1);

  const current = verseAt(index);
  const active = focused && foreground;

  const record = () => {
    if (recorded.current === index) return;
    recorded.current = index;
    addHistory(current.chapter, current.verse);
    markCompleted(current.id);
  };

  const audio = useReelAudio({
    index,
    verseId: current.id,
    nextVerseId: verseAt(index + 1).id,
    language,
    active,
    onFinish: record,
  });

  const dwelled = useEffectEvent(() => record());
  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => dwelled(), DWELL_MS);
    return () => clearTimeout(id);
  }, [active, index]);

  // Rotation and split view change the page height: stay on the same verse, and ignore the
  // scroll events of the old geometry until the list has settled.
  const keepPlace = useEffectEvent(() => {
    if (size) list.current?.scrollToOffset({ offset: index * size.height, animated: false });
  });
  useLayoutEffect(() => {
    if (!resizing.current) return;
    keepPlace();
    const frame = requestAnimationFrame(() => keepPlace());
    const done = setTimeout(() => {
      keepPlace();
      resizing.current = false;
    }, 250);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(done);
    };
  }, [size]);

  const onLayout = (e: LayoutChangeEvent) => {
    const width = Math.round(e.nativeEvent.layout.width);
    const height = e.nativeEvent.layout.height;
    if (height < 1 || (size && size.width === width && size.height === height)) return;
    if (size) resizing.current = true;
    setSize({ width, height });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!size || resizing.current) return;
    const next = Math.min(pages.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / size.height)));
    if (next === index) return;
    setIndex(next);
    tap();
    if (!hintSeen) setHintSeen(true);
  };

  const step = (by: 1 | -1) => {
    const next = index + by;
    if (!size || next < 0 || next >= pages.length) return;
    stepped.current = true;
    list.current?.scrollToOffset({ offset: next * size.height, animated: true });
  };

  // After "Next verse" from a screen reader, move its focus to the verse that arrived.
  useEffect(() => {
    if (!stepped.current) return;
    stepped.current = false;
    const id = setTimeout(() => {
      if (surface.current) AccessibilityInfo.sendAccessibilityEvent(surface.current, "focus");
    }, 450);
    return () => clearTimeout(id);
  }, [index]);

  const share = (id: string) => {
    if (imageSharingSupported) setSharing(id);
    else void shareVerseLink(id, language, tr.get(id)?.simple ?? "");
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace("/home"));

  return (
    <View style={{ flex: 1, backgroundColor: palettes.dark.background }} onLayout={onLayout}>
      {focused ? <StatusBar style="light" /> : null}
      {size ? (
        <FlatList
          ref={list}
          data={pages}
          keyExtractor={String}
          style={{ flex: 1 }}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          overScrollMode="never"
          scrollsToTop={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          getItemLayout={(_, i) => ({ length: size.height, offset: size.height * i, index: i })}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={3}
          removeClippedSubviews={process.env.EXPO_OS !== "web"}
          onEndReachedThreshold={2}
          onEndReached={() => setRounds(Math.ceil((index + 1) / verses.length) + 1)}
          renderItem={({ item }) => {
            const v = verseAt(item);
            const isActive = item === index;
            const saved = isBookmarked(v.id);
            const liked = isFavorite(v.id);
            return (
              <ReelPage
                verse={v}
                text={tr.ready ? (tr.get(v.id)?.simple ?? "") : null}
                loadError={!!tr.error}
                onRetry={tr.retry}
                language={language}
                fontSize={fontSize}
                size={size}
                active={isActive}
                isDaily={v.id === dailyId}
                liked={liked}
                saved={saved}
                soundOn={audio.soundOn}
                playing={isActive && audio.playing}
                loading={isActive && audio.loading}
                paused={isActive && audio.paused}
                progress={audio.progress}
                surfaceRef={isActive ? surface : undefined}
                onTap={audio.toggle}
                onLike={() => {
                  tap();
                  setHintHidden(true);
                  if (!liked) toggleFavorite(v.id);
                }}
                onToggleLike={() => toggleFavorite(v.id)}
                onToggleSave={() => {
                  if (saved) {
                    removeBookmark(v.id);
                    toast.info(t("bookmarkRemovedToast", language));
                  } else {
                    addBookmark(v.id);
                    toast.success(t("bookmarkSavedToast", language));
                  }
                }}
                onShare={() => share(v.id)}
                onOpen={() => router.push(`/verse/${v.id}`)}
                onToggleSound={audio.toggleSound}
                onStep={step}
              />
            );
          }}
        />
      ) : null}

      {size && !hintSeen && !hintHidden && !audio.paused && verses.length > 1 ? <SwipeHint language={language} top={insets.top + spacing.sm + 44 + spacing.lg} /> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("close", language)}
        hitSlop={spacing.sm}
        onPress={() => {
          tap();
          close();
        }}
        style={({ pressed }) => ({
          position: "absolute",
          top: insets.top + spacing.sm,
          left: insets.left + spacing.lg,
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: pressed ? "rgba(10,12,20,0.7)" : "rgba(10,12,20,0.42)",
        })}
      >
        <Icon name="close" size={20} color="#FFFFFF" />
      </Pressable>

      <ShareVerseSheet verseId={sharing} onClose={() => setSharing(null)} />
    </View>
  );
}

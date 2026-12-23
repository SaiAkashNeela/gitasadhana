import { clearAllPreloadedSources, preload, useAudioPlayer } from "expo-audio";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useSharedValue } from "react-native-reanimated";

import { toast } from "@/components/toast";
import { t } from "@/i18n";
import { playableUri } from "@/lib/downloads";
import { REELS_SOUND_KEY } from "@/lib/reels";
import { useStored } from "@/lib/storage";
import { useAudio } from "@/providers/audio";

/** Long enough to skip loading verses that are only flicked past. */
const SETTLE_MS = 140;
const PRELOAD_AFTER_MS = 1500;
/** Players report short "not playing" gaps while they start and refill: a real pause lasts. */
const OUTSIDE_PAUSE_MS = 500;

/** Browsers refuse sound until the visitor has interacted with the page. */
function soundBlocked() {
  if (process.env.EXPO_OS !== "web") return false;
  return globalThis.navigator?.userActivation?.hasBeenActive === false;
}

/** The player is released with the screen; a late call must not crash. */
function quietly(fn: () => void) {
  try {
    fn();
  } catch {}
}

/**
 * Recitation for the verse on screen in Verse Reels. It has its own player rather than the
 * app-wide one: that one drives the mini player and the lock screen and keeps going in the
 * background, while a reel must fall silent the moment it leaves the screen. Starting a reel
 * pauses the app-wide player, so the two never sound together.
 */
export function useReelAudio({
  index,
  verseId,
  nextVerseId,
  language,
  active,
  onFinish,
}: {
  /** Position in the feed; pausing applies to this page only. */
  index: number;
  verseId: string;
  nextVerseId: string;
  language: string;
  /** The screen is focused and the app is in the foreground. */
  active: boolean;
  onFinish: () => void;
}) {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const global = useAudio();
  const [soundOn, setSoundOn] = useStored(REELS_SOUND_KEY, true);
  const [pausedAt, setPausedAt] = useState<number | null>(() => (soundBlocked() ? index : null));
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [page, setPage] = useState(index);
  const progress = useSharedValue(0);
  const loaded = useRef(false);

  // Every page starts on its own when swiped to, even one that was paused or finished before.
  if (page !== index) {
    setPage(index);
    setPausedAt(soundBlocked() ? index : null);
    setStartedAt(null);
  }

  const paused = pausedAt === index;
  const running = active && soundOn && !paused;

  const pauseGlobal = useEffectEvent(() => global.pause());
  const finished = useEffectEvent(() => {
    quietly(() => void player.seekTo(0));
    progress.set(0);
    setPausedAt(index);
    onFinish();
  });
  const failed = useEffectEvent(() => {
    loaded.current = false;
    setPausedAt(index);
    toast.error(t("reelsAudioError", language));
  });

  // Another page (or language) always starts from the top.
  useEffect(() => {
    loaded.current = false;
    progress.set(0);
  }, [index, verseId, language, progress]);

  useEffect(() => {
    if (!running) return;
    let live = false;
    let wasPlaying = false;
    let outsidePause: ReturnType<typeof setTimeout> | undefined;
    pauseGlobal();

    const start = setTimeout(
      () =>
        quietly(() => {
          if (!loaded.current) {
            player.replace({ uri: playableUri(language, verseId) });
            loaded.current = true;
          }
          live = true;
          player.play();
        }),
      loaded.current ? 0 : SETTLE_MS,
    );

    const sub = player.addListener("playbackStatusUpdate", (s) => {
      if (!live) return;
      clearTimeout(outsidePause);
      if (s.error) {
        failed();
        return;
      }
      const duration = Number.isFinite(s.duration) ? s.duration : 0;
      if (s.didJustFinish || (wasPlaying && !s.playing && duration > 0 && s.currentTime >= duration - 0.3)) {
        finished();
        return;
      }
      if (duration > 0) progress.set(Math.min(1, s.currentTime / duration));
      if (s.playing && s.isLoaded && !s.isBuffering) {
        wasPlaying = true;
        setStartedAt(index);
      } else if (wasPlaying && !s.playing && !s.isBuffering) {
        // Paused from outside: a phone call, unplugged headphones, another app.
        outsidePause = setTimeout(
          () =>
            quietly(() => {
              if (!player.playing && !player.isBuffering) setPausedAt(index);
            }),
          OUTSIDE_PAUSE_MS,
        );
      }
    });

    return () => {
      clearTimeout(start);
      clearTimeout(outsidePause);
      sub.remove();
      quietly(() => player.pause());
    };
  }, [running, index, verseId, language, player, progress]);

  // Fetch the next recitation once this one is under way. Native only: it is instant there,
  // while browsers would download the whole file a second time.
  const playing = running && startedAt === index;
  useEffect(() => {
    if (!playing || process.env.EXPO_OS === "web") return;
    const uri = playableUri(language, nextVerseId);
    if (!uri.startsWith("http")) return;
    const id = setTimeout(() => {
      clearAllPreloadedSources().catch(() => {});
      preload({ uri }).catch(() => {});
    }, PRELOAD_AFTER_MS);
    return () => clearTimeout(id);
  }, [playing, language, nextVerseId]);

  useEffect(
    () => () => {
      if (process.env.EXPO_OS !== "web") clearAllPreloadedSources().catch(() => {});
    },
    [],
  );

  return {
    /** 0 to 1, updated without re-rendering. */
    progress,
    soundOn,
    playing,
    loading: running && startedAt !== index,
    paused: soundOn && paused,
    /** Tapping a page: pause or resume, or bring the sound back when it is off. */
    toggle: () => {
      if (!soundOn) {
        setSoundOn(true);
        setPausedAt(null);
      } else setPausedAt(paused ? null : index);
    },
    toggleSound: () => {
      setSoundOn(!soundOn);
      setPausedAt(null);
    },
  };
}

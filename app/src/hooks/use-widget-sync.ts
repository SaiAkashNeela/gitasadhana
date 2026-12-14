import { useEffect } from "react";
import { AppState } from "react-native";

import { useProgress } from "@/providers/progress";
import { syncWidgets } from "@/widgets/sync";

/**
 * Keeps the home-screen and lock-screen widgets in step with the app: the coming days'
 * verses in the reader's language and the current streak. Runs on launch, whenever the
 * language or streak changes, and each time the app comes back to the foreground.
 */
export function useWidgetSync() {
  const { language, profile } = useProgress();
  const streak = profile.streak;

  useEffect(() => {
    const run = () => {
      syncWidgets(language, streak).catch((e: unknown) => {
        if (__DEV__) console.warn("[widgets] sync failed:", e);
      });
    };
    run();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") run();
    });
    return () => sub.remove();
  }, [language, streak]);
}

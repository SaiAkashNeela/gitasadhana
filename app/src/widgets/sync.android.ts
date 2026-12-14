import { requestWidgetUpdate } from "react-native-android-widget";

import { ANDROID_WIDGETS, renderFor } from "./android";
import { buildWidgetPayload, savePayload } from "./data";

/**
 * Saves the coming days for the widget task handler (which also re-renders the widgets
 * every hour, so they move to the next day without the app) and redraws any widgets on
 * the home or lock screen now.
 */
export async function syncWidgets(language: string, streak: number) {
  const payload = await buildWidgetPayload(language, streak);
  savePayload(payload);
  await Promise.all(
    ANDROID_WIDGETS.map((name) =>
      requestWidgetUpdate({
        widgetName: name,
        renderWidget: (info) => renderFor(name, info, payload),
      }),
    ),
  );
}

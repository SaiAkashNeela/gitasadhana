import { registerWidgetTaskHandler } from "react-native-android-widget";

import { widgetTaskHandler } from "./android";

// Runs headless when Android adds, resizes or refreshes a widget, so it must be registered
// from the entry file, before the app's UI.
registerWidgetTaskHandler(widgetTaskHandler);

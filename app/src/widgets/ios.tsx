import { Circle, HStack, Image, Rectangle, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import {
  clipped,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  kerning,
  lineLimit,
  lineSpacing,
  minimumScaleFactor,
  opacity,
  padding,
  resizable,
  aspectRatio,
  textCase,
  widgetAccentedRenderingMode,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

import type { StreakDay, VerseDay } from "./data";

/**
 * iOS widgets (WidgetKit, through expo-widgets). Each layout below is serialized and run by
 * the widget extension, not the app: it may only use @expo/ui components and modifiers and
 * plain JavaScript — no imports, hooks or module-level values (colors are written inline).
 * Names here must match `widgets[].name` in app.json.
 */

export type VerseWidgetProps = VerseDay & { image: string };

/** Verse of the Day: the chapter's art on the home screen, the words alone on the Lock Screen. */
export const verseWidget = createWidget<VerseWidgetProps>("GitaVerse", (props: VerseWidgetProps, env: WidgetEnvironment) => {
  "widget";
  if (env.widgetFamily === "accessoryRectangular") {
    return (
      <VStack
        alignment="leading"
        spacing={1}
        modifiers={[
          frame({ minWidth: 0, maxWidth: 10000, minHeight: 0, maxHeight: 10000, alignment: "leading" }),
          containerBackground("clear", "widget"),
          widgetURL(props.url),
        ]}
      >
        <Text modifiers={[font({ size: 12, weight: "semibold" }), opacity(0.75), lineLimit(1)]}>{props.reference}</Text>
        <Text modifiers={[font({ size: 15, design: "serif" }), lineLimit(3), minimumScaleFactor(0.85)]}>{props.text}</Text>
      </VStack>
    );
  }

  const large = env.widgetFamily === "systemLarge" || env.widgetFamily === "systemExtraLarge";
  const fill = frame({ minWidth: 0, maxWidth: 10000, minHeight: 0, maxHeight: 10000 });
  return (
    <ZStack alignment="bottomLeading" modifiers={[containerBackground("#1E1A14", "widget"), widgetURL(props.url)]}>
      {props.image ? (
        <Image
          uiImage={props.image}
          modifiers={[resizable(), aspectRatio({ contentMode: "fill" }), fill, clipped(), widgetAccentedRenderingMode("desaturated")]}
        />
      ) : null}
      <Rectangle
        modifiers={[
          fill,
          foregroundStyle({
            type: "linearGradient",
            colors: ["#0C090600", "#0C090600", "#0C09069E", "#0C0906EB"],
            startPoint: { x: 0.5, y: 0 },
            endPoint: { x: 0.5, y: 1 },
          }),
        ]}
      />
      <VStack alignment="leading" spacing={large ? 6 : 4} modifiers={[padding({ all: large ? 18 : 14 })]}>
        <Spacer />
        <Text
          modifiers={[font({ size: 11, weight: "semibold" }), kerning(1.2), textCase("uppercase"), foregroundStyle("#E3AA58"), lineLimit(1)]}
        >
          {large ? props.label : props.reference}
        </Text>
        {large ? (
          <Text modifiers={[font({ size: 13, design: "serif" }), foregroundStyle("#F3E7D4"), opacity(0.9), lineLimit(1)]}>
            {props.reference}
          </Text>
        ) : null}
        <Text
          modifiers={[
            font({ size: large ? 18 : 15, design: "serif", weight: "medium" }),
            foregroundStyle("#FFF8EC"),
            lineLimit(large ? 2 : 1),
            minimumScaleFactor(0.8),
          ]}
        >
          {props.sanskrit}
        </Text>
        <Text
          modifiers={[
            font({ size: large ? 17 : 14, design: "serif" }),
            foregroundStyle("#EADFCC"),
            lineSpacing(2),
            lineLimit(large ? 5 : 2),
          ]}
        >
          {props.text}
        </Text>
      </VStack>
    </ZStack>
  );
});

/** Sadhana streak: the diya, the day count and the last seven days. */
export const streakWidget = createWidget<StreakDay>("GitaStreak", (props: StreakDay, env: WidgetEnvironment) => {
  "widget";
  const lit = props.count > 0;
  const flame = lit ? "#E3AA58" : "#7A6A52";
  const dots = props.days.map((on, i) => (
    <Circle
      key={i}
      modifiers={[
        frame({ width: 11, height: 11 }),
        foregroundStyle(on ? flame : "#3A3226"),
      ]}
    />
  ));
  return (
    <VStack
      alignment="leading"
      spacing={0}
      modifiers={[
        frame({ minWidth: 0, maxWidth: 10000, minHeight: 0, maxHeight: 10000, alignment: "topLeading" }),
        containerBackground("#1E1A14", "widget"),
        widgetURL(props.url),
      ]}
    >
      <Image systemName="flame.fill" size={24} color={flame} />
      <Spacer />
      <Text modifiers={[font({ size: 40, design: "serif", weight: "medium" }), foregroundStyle("#F3E7D4"), lineLimit(1)]}>
        {String(props.count)}
      </Text>
      <Text
        modifiers={[
          font({ size: env.widgetFamily === "systemSmall" ? 12 : 13 }),
          foregroundStyle("#C9B694"),
          lineLimit(2),
          minimumScaleFactor(0.8),
        ]}
      >
        {props.caption}
      </Text>
      <Spacer />
      <HStack spacing={0}>
        {dots[0]}
        <Spacer />
        {dots[1]}
        <Spacer />
        {dots[2]}
        <Spacer />
        {dots[3]}
        <Spacer />
        {dots[4]}
        <Spacer />
        {dots[5]}
        <Spacer />
        {dots[6]}
      </HStack>
    </VStack>
  );
});

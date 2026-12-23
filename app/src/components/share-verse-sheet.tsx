import { useRef, useState } from "react";
import { Modal, PixelRatio, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, IconButton } from "@/components/button";
import { Text } from "@/components/text";
import { toast } from "@/components/toast";
import { VerseImage } from "@/components/verse-image";
import { t } from "@/i18n";
import { getVerse, useTranslations } from "@/lib/gita";
import { imageShareCopiesLink, shareVerseImage, shareVerseLink } from "@/lib/share";
import { useProgress } from "@/providers/progress";
import { useTheme } from "@/providers/theme";
import { radius, spacing } from "@/theme";

/** The shared picture is 1080 × 1920 pixels on every phone. */
const CARD_WIDTH = 1080 / PixelRatio.get();

/** Share a verse as a picture or as a link. Open while `verseId` is set. */
export function ShareVerseSheet({ verseId, onClose }: { verseId: string | null; onClose: () => void }) {
  return (
    <Modal visible={verseId !== null} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {verseId ? <Sheet key={verseId} verseId={verseId} onClose={onClose} /> : null}
    </Modal>
  );
}

function Sheet({ verseId, onClose }: { verseId: string; onClose: () => void }) {
  const { colors } = useTheme();
  const { language } = useProgress();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const tr = useTranslations(language);
  const card = useRef<View>(null);
  const [artReady, setArtReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const verse = getVerse(verseId);
  const text = tr.get(verseId)?.simple;
  // The real card, shown scaled down: what you see is exactly what gets shared.
  const previewHeight = Math.min(400, Math.max(190, height - insets.top - insets.bottom - 330));
  const previewWidth = (previewHeight * 9) / 16;

  // The sheet stays up until sharing ends: iOS can't present the share sheet from a
  // modal that is on its way out.
  const shareImage = async () => {
    if (!card.current) return;
    setBusy(true);
    try {
      await shareVerseImage(card.current, verseId, language);
      onClose();
    } catch {
      setBusy(false);
      onClose();
      toast.error(t("shareImageFailed", language));
    }
  };

  const shareLink = async () => {
    await shareVerseLink(verseId, language, text ?? "");
    onClose();
  };

  return (
    // The backdrop isn't an accessibility element: as one, it would hide the card from screen readers.
    <Pressable accessible={false} onPress={onClose} style={{ flex: 1, paddingHorizontal: spacing.md, backgroundColor: colors.overlay, justifyContent: "flex-end" }}>
      <Pressable
        accessible={false}
        accessibilityViewIsModal
        onPress={() => {}}
        style={{
          marginBottom: insets.bottom + spacing.md,
          padding: spacing.lg,
          gap: spacing.lg,
          borderRadius: radius.xl,
          borderCurve: "continuous",
          backgroundColor: colors.background,
          alignSelf: "center",
          width: "100%",
          maxWidth: 480,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="heading" numberOfLines={1} accessibilityRole="header">
              {t("share", language)}
            </Text>
            <Text variant="footnote" tone="soft" numberOfLines={1}>
              {t("bhagavadGita", language)} {verseId}
            </Text>
          </View>
          <IconButton icon="close" label={t("close", language)} onPress={onClose} tone="filled" size={16} />
        </View>

        {verse && text ? (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ alignSelf: "center", width: previewWidth, height: previewHeight, borderRadius: radius.md, borderCurve: "continuous", overflow: "hidden" }}
          >
            <View style={{ position: "absolute", top: 0, left: 0, transformOrigin: "top left", transform: [{ scale: previewWidth / CARD_WIDTH }] }}>
              <VerseImage ref={card} verse={verse} text={text} language={language} width={CARD_WIDTH} onReady={() => setArtReady(true)} />
            </View>
          </View>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <Button icon="image" title={t("shareAsImage", language)} onPress={shareImage} loading={busy} disabled={!text || !artReady} />
          <Button icon="link" variant="secondary" title={t("shareLink", language)} onPress={shareLink} disabled={busy} />
          {imageShareCopiesLink ? (
            <Text variant="caption" tone="soft" center style={{ marginTop: spacing.xs }}>
              {t("shareImageCopiesLink", language)}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Pressable>
  );
}

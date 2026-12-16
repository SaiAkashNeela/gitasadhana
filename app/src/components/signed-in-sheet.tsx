import { Image } from "expo-image";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, IconButton } from "@/components/button";
import { Text } from "@/components/text";
import { useNewsletterPref } from "@/hooks/use-newsletter-pref";
import { t } from "@/i18n";
import { useProgress } from "@/providers/progress";
import { useTheme } from "@/providers/theme";
import { fonts, radius, spacing } from "@/theme";

/**
 * Shown right after a fresh sign-in: who you're signed in as and the email digest choice,
 * in a small sheet you can close straight away (tap outside, ✕, Done or back).
 */
export function SignedInSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, profile, language } = useProgress();
  const { pref, options, choose } = useNewsletterPref();
  const name = profile.name === "Seeker" ? t("seeker", language) : profile.name;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {/* The backdrop closes on tap but isn't an accessibility element: as one, it would hide the
          card from VoiceOver/TalkBack. Screen readers use ✕, Done or the back gesture instead. */}
      <Pressable accessible={false} onPress={onClose} style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" }}>
        {/* Taps inside the card must not close it. */}
        <Pressable
          accessible={false}
          accessibilityViewIsModal
          onPress={() => {}}
          style={{
            marginHorizontal: spacing.md,
            marginBottom: insets.bottom + spacing.md,
            padding: spacing.lg,
            gap: spacing.md,
            borderRadius: radius.xl,
            borderCurve: "continuous",
            backgroundColor: colors.background,
            alignSelf: "center",
            width: "100%",
            maxWidth: 480,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            {user?.photoURL ? (
              <Image source={{ uri: user.photoURL }} style={{ width: 44, height: 44, borderRadius: 22 }} cachePolicy="disk" />
            ) : (
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.accent }}>{name.charAt(0).toUpperCase()}</Text>
              </View>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="heading" numberOfLines={1}>
                {t("signedInTitle", language)}
              </Text>
              <Text variant="footnote" tone="soft" numberOfLines={1}>
                {profile.email || name}
              </Text>
            </View>
            <IconButton icon="close" label={t("close", language)} onPress={onClose} tone="filled" size={16} />
          </View>

          <View style={{ gap: spacing.sm }}>
            <Text variant="overline" tone="soft">
              {t("emailNotifications", language)}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {options.map((o) => {
                const active = pref === o.value;
                return (
                  <Pressable
                    key={o.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={`${o.label}, ${o.desc}`}
                    onPress={() => choose(o.value)}
                    style={({ pressed }) => ({
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      borderRadius: radius.full,
                      borderCurve: "continuous",
                      backgroundColor: active ? colors.accent : pressed ? colors.surfaceMuted : colors.surface,
                    })}
                  >
                    <Text variant="footnote" style={{ color: active ? colors.onAccent : colors.ink }}>
                      {o.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text variant="caption" tone="faint">
              {t("changesSavedNote", language)}
            </Text>
          </View>

          <Button title={t("done", language)} onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

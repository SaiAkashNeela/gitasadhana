import { toast } from "@/components/toast";
import { t } from "@/i18n";
import { sendNewsletterEmail } from "@/lib/email";
import { useStored } from "@/lib/storage";
import { useProgress } from "@/providers/progress";

export type Frequency = "daily" | "weekly" | "monthly" | "none";

/** The email digest choice, shared by Account Settings and the sign-in sheet. Saves on tap. */
export function useNewsletterPref() {
  const { user, language } = useProgress();
  const [pref, setPref] = useStored<Frequency>("gita_newsletter_pref", "daily");

  const options: { value: Frequency; label: string; desc: string }[] = [
    { value: "daily", label: t("dailyDigest", language), desc: t("dailyDigestDesc", language) },
    { value: "weekly", label: t("weeklyDigest", language), desc: t("weeklyDigestDesc", language) },
    { value: "monthly", label: t("monthlyDigest", language), desc: t("monthlyDigestDesc", language) },
    { value: "none", label: t("noEmails", language), desc: t("noEmailsDesc", language) },
  ];

  const choose = async (value: Frequency) => {
    const previous = pref;
    setPref(value);
    if (!user?.email) return;
    try {
      await sendNewsletterEmail(user.email, value);
    } catch {
      setPref(previous);
      toast.error(t("emailPrefsFailed", language));
    }
  };

  return { pref, options, choose };
}

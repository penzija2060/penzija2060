import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";

import Reserve from "@/components/ui/Reserve";
import Text from "@/components/ui/Text";

import type { ActionMessage } from "../useReviewAction";
import { REVIEW_ERROR_CODES } from "../utils/rules";

// The line under a section's title that answers a press ("Зачувано.", or why not). Its room is that
// of the longest answer it can hold, so an answer never moves what is below it.
export default function StatusLine({ message }: { message: ActionMessage | null }) {
  const { t } = useTranslation();
  const candidates = [
    t("review.saved"),
    t("review.errors.network"),
    t("review.mps.letterDone", { count: 120 }),
    ...REVIEW_ERROR_CODES.map((code) => t(`review.errors.${code}`)),
  ];

  return (
    <Reserve
      candidates={candidates.map((text) => (
        <Text key={text} style={styles.text("error")}>
          {text}
        </Text>
      ))}
    >
      {message ? (
        <Text role={message.tone === "ok" ? "status" : "alert"} style={styles.text(message.tone)}>
          {message.text}
        </Text>
      ) : null}
    </Reserve>
  );
}

const styles = StyleSheet.create((theme) => ({
  text: (tone: "ok" | "error") => ({
    fontWeight: "600",
    color: tone === "ok" ? theme.tones.good.ink : theme.tones.bad.ink,
  }),
}));

import { useLocalSearchParams } from "expo-router";
import { ownRequestHeaders } from "@/lib/ownRequest";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import SectionHead from "@/components/layout/SectionHead";
import Button from "@/components/ui/Button";
import Text from "@/components/ui/Text";
import { useHydrated } from "@/hooks/useHydrated";

import type { JoinFormData } from "../types";
import { parseConfirmResponse, type ConfirmFailure } from "../utils/state";
import Enabled from "./Enabled";
import JoinForm from "./JoinForm";

type Props = {
  // False when the address carries no well-formed `t`.
  tokenPresent: boolean;
  form: JoinFormData;
};

type Status = "idle" | "sending" | ConfirmFailure | "error";

const FAILURE_TEXT = {
  expired: "join.expired",
  invalid: "join.invalid",
  error: "join.error",
} as const;

// The page the confirmation email links to. Opening it confirms nothing (mail scanners fetch
// links): it shows one button, and only the POST that button sends confirms the pledge.
export default function ConfirmScreen({ tokenPresent, form }: Props) {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const params = useLocalSearchParams<{ t?: string }>();
  const token = typeof params.t === "string" ? params.t : "";
  const [status, setStatus] = useState<Status>("idle");

  const failure = !tokenPresent
    ? "invalid"
    : status === "expired" || status === "invalid" || status === "error"
      ? status
      : null;
  const enabled = hydrated && status !== "sending";

  const confirm = async () => {
    if (!enabled) return;
    setStatus("sending");
    try {
      const response = await fetch("/api/potvrdi", {
        method: "POST",
        headers: ownRequestHeaders(),
        body: JSON.stringify({ t: token }),
      });
      // A failure on our side can be tried again; it is not an invalid or expired link.
      if (response.status >= 500) {
        setStatus("error");
        return;
      }
      const result = parseConfirmResponse(await response.json());
      if ("failure" in result) {
        setStatus(result.failure);
        return;
      }
      // A full page load, so the welcome page is rendered fresh with `no-store` and replaces this
      // address in the history. The button stays disabled while the browser navigates.
      if (Platform.OS === "web") window.location.replace(result.redirect);
    } catch {
      setStatus("error");
    }
  };

  // An expired or unknown link ends here with the join form; a network error can be retried.
  const showForm = failure === "expired" || failure === "invalid";

  return (
    <Page>
      <View style={styles.section}>
        <SectionHead
          level="h1"
          title={t("join.confirmTitle")}
          lead={t(failure ? FAILURE_TEXT[failure] : "join.confirmText")}
        />
        {showForm ? (
          <JoinForm {...form} source="/potvrdi" />
        ) : (
          <>
            <Enabled enabled={enabled}>
              <Button
                label={t("join.confirmButton")}
                testID="join-confirm"
                disabled={!enabled}
                onPress={() => void confirm()}
              />
            </Enabled>
            {failure === null ? <Text variant="small">{t("join.pending")}</Text> : null}
          </>
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: {
    gap: theme.space.s4,
  },
}));

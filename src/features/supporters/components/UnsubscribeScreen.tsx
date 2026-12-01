import { useLocalSearchParams } from "expo-router";
import { ownRequestHeaders } from "@/lib/ownRequest";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import SectionHead from "@/components/layout/SectionHead";
import Button from "@/components/ui/Button";
import Text from "@/components/ui/Text";
import { useHydrated } from "@/hooks/useHydrated";

import Enabled from "./Enabled";

type Props = {
  // `none`: the address has no `m`; `invalid`: an unknown or used one; `ready`: it works.
  state: "none" | "invalid" | "ready";
};

type Status = "idle" | "sending" | "deleted" | "invalid" | "error";

// Deleting is one button that POSTs: opening the page deletes nothing, so a mail scanner that
// fetches the link cannot delete a pledge.
export default function UnsubscribeScreen({ state }: Props) {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const params = useLocalSearchParams<{ m?: string }>();
  const manageToken = typeof params.m === "string" ? params.m : "";
  const [status, setStatus] = useState<Status>("idle");

  const enabled = hydrated && status !== "sending";

  const remove = async () => {
    if (!enabled) return;
    setStatus("sending");
    try {
      const response = await fetch("/api/odjavi", {
        method: "POST",
        headers: ownRequestHeaders(),
        body: JSON.stringify({ m: manageToken }),
      });
      const body: unknown = await response.json();
      const ok =
        body !== null && typeof body === "object" && (body as { ok?: unknown }).ok === true;
      setStatus(ok ? "deleted" : response.ok ? "invalid" : "error");
    } catch {
      setStatus("error");
    }
  };

  if (status === "deleted") {
    return (
      <Page>
        <View style={styles.section}>
          <SectionHead level="h1" title={t("join.unsubscribe.title")} lead={t("join.deleted")} />
        </View>
      </Page>
    );
  }

  const unusable = state === "invalid" || status === "invalid";
  const lead =
    state === "none"
      ? t("join.unsubscribe.noToken")
      : unusable
        ? t("join.invalid")
        : status === "error"
          ? t("join.error")
          : t("join.unsubscribe.text");

  return (
    <Page>
      <View style={styles.section}>
        <SectionHead level="h1" title={t("join.unsubscribe.title")} lead={lead} />
        {state === "none" ? <Text variant="small">{t("join.pending")}</Text> : null}
        {state === "ready" && !unusable ? (
          <Enabled enabled={enabled}>
            <Button
              label={t("join.unsubscribe.button")}
              testID="join-delete"
              disabled={!enabled}
              onPress={() => void remove()}
            />
          </Enabled>
        ) : null}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: {
    gap: theme.space.s4,
  },
}));

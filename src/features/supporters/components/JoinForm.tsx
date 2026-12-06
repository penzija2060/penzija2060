import { createElement, useState, type ChangeEvent } from "react";
import { ownRequestHeaders } from "@/lib/ownRequest";
import { useTranslation } from "react-i18next";
import { Platform, TextInput, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import Button from "@/components/ui/Button";
import Text from "@/components/ui/Text";
import { useHydrated } from "@/hooks/useHydrated";
import { useFormat } from "@/i18n/format";
import { useLanguage } from "@/i18n/provider";

import CheckEmail from "./CheckEmail";
import Enabled from "./Enabled";
import ExternalButton from "./ExternalButton";

type Props = {
  // One more than the last number ever assigned (`nextNumber`), shown as "you would be #N".
  nextNumber: number;
  // False when the email service is not configured (production only): the form is replaced.
  emailAvailable: boolean;
  // The preview deploy sends from a test sender that reaches only the maintainer.
  emailSenderIsTest: boolean;
  viberUrl?: string;
  // The page the visitor joins from, stored with the pledge.
  source: string;
  // The heading level of the "check your email" notice: 2 when the form sits under the page's h1
  // (the default), 3 under a section's h2.
  headingLevel?: 2 | 3;
};

type Status = "idle" | "sending" | "sent" | "invalid" | "limited" | "error";

const MESSAGE = {
  invalid: "join.emailInvalid",
  limited: "join.rateLimited",
  error: "join.error",
} as const;

// The pledge form. Every accepted submission becomes the same "check your email" notice, so the
// form never reveals whether an address is already known. It stays disabled until the page's
// JavaScript runs: a form typed into earlier would be reset by hydration.
export default function JoinForm({
  nextNumber,
  emailAvailable,
  emailSenderIsTest,
  viberUrl,
  source,
  headingLevel = 2,
}: Props) {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const language = useLanguage();
  const { number } = useFormat();
  const hydrated = useHydrated();
  const [email, setEmail] = useState("");
  // The honeypot: people never see this field, bots fill it.
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  if (!emailAvailable) {
    return (
      <View style={styles.card}>
        <Text>{t("join.unavailable")}</Text>
      </View>
    );
  }
  if (status === "sent") return <CheckEmail level={headingLevel} />;

  const enabled = hydrated && status !== "sending";
  const problem =
    status === "invalid" || status === "limited" || status === "error" ? MESSAGE[status] : null;

  const submit = async () => {
    if (!enabled) return;
    setStatus("sending");
    try {
      const response = await fetch("/api/pledge", {
        method: "POST",
        headers: ownRequestHeaders(),
        body: JSON.stringify({ email, language, source, website }),
      });
      if (response.ok) setStatus("sent");
      else if (response.status === 429) setStatus("limited");
      else if (response.status === 400) setStatus("invalid");
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  };

  return (
    <View style={styles.form}>
      <View style={styles.row}>
        <TextInput
          aria-label={t("join.emailLabel")}
          placeholder={t("join.emailPlaceholder")}
          placeholderTextColor={theme.colors.muted}
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          returnKeyType="send"
          value={email}
          editable={enabled}
          onChangeText={setEmail}
          onSubmitEditing={() => void submit()}
          style={styles.input}
        />
        <Enabled enabled={enabled}>
          <Button
            label={status === "sending" ? t("join.sending") : t("join.cta")}
            disabled={!enabled}
            onPress={() => void submit()}
          />
        </Enabled>
        {viberUrl ? <ExternalButton href={viberUrl} label={t("join.viber")} /> : null}
      </View>
      {Platform.OS === "web" ? (
        <View aria-hidden style={styles.honeypot}>
          {createElement("input", {
            type: "text",
            name: "website",
            tabIndex: -1,
            autoComplete: "off",
            "aria-label": t("join.honeypot"),
            value: website,
            onChange: (event: ChangeEvent<HTMLInputElement>) => setWebsite(event.target.value),
          })}
        </View>
      ) : null}
      {problem ? (
        <Text role="alert" style={styles.problem}>
          {t(problem)}
        </Text>
      ) : null}
      <Text variant="small">{t("join.trust", { number: number(nextNumber) })}</Text>
      <Text variant="small">{t("join.consentNote")}</Text>
      {emailSenderIsTest ? (
        <Text variant="small" style={styles.preview}>
          {t("join.previewNotice")}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.pad,
  },
  form: {
    gap: theme.space.s3,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.space.s3,
  },
  input: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 260,
    minWidth: 220,
    minHeight: 50,
    paddingHorizontal: theme.space.s4,
    paddingVertical: theme.space.s2,
    borderWidth: 1,
    borderColor: theme.colors.lineStrong,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.card,
    color: theme.colors.ink,
    fontFamily: theme.fonts.body,
    ...theme.typography.body,
  },
  // Out of sight and out of reach, but present for a bot that fills every field.
  honeypot: {
    position: "absolute",
    left: -10000,
    width: 1,
    height: 1,
    overflow: "hidden",
  },
  problem: {
    color: theme.tones.bad.ink,
    fontWeight: "600",
  },
  preview: {
    padding: theme.space.s3,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.tones.mid.surface,
    color: theme.tones.mid.ink,
  },
}));

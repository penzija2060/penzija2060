import { createElement, useState, type ChangeEvent } from "react";
import { ownRequestHeaders } from "@/lib/ownRequest";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Reserve from "@/components/ui/Reserve";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Heading from "@/components/ui/Heading";
import RadioGroup from "@/components/ui/RadioGroup";
import Text from "@/components/ui/Text";
import Enabled from "@/features/supporters/components/Enabled";
import { useLanguage } from "@/i18n/provider";

import { AGREEMENT_CONSENT, AGREEMENT_CONSENT_VERSION } from "../data/agreement";
import { ENDORSE_ERRORS, isEndorseError, type EndorseError, type EndorsementKind } from "../types";
import { parseEndorsement } from "../utils/input";
import Field from "./Field";

type Props = {
  kind: EndorsementKind;
  onKindChange: (kind: EndorsementKind) => void;
  // Sample mode has no database to keep a signature in: the form is replaced by a notice.
  unavailable: boolean;
};

const EMPTY = { name: "", title: "", website: "", quote: "", email: "" };
type Fields = typeof EMPTY;

// Every message the form's status line can show: the line's room is that of the longest, so the
// answer to a submission never moves anything.
const MESSAGES = ["allies.form.submitted", ...ENDORSE_ERRORS] as const;

// What the server's refusal says, as a message key. Never the server's own words.
async function problemOf(response: Response): Promise<EndorseError> {
  try {
    const body: unknown = await response.json();
    const error = body !== null && typeof body === "object" && "error" in body ? body.error : null;
    return isEndorseError(error) ? error : "allies.form.error";
  } catch {
    return "allies.form.error";
  }
}

// The sign form, opened under the agreement by either button. One form for both kinds of signer;
// the consent box is never ticked for the visitor and the button waits for it. The page checks
// the answers with the same function the server does, so a mistake is named at once and the same
// way. A bot fills the field a person never sees (`website_confirm`, not `website`, which is the
// signer's own site) and is thanked and ignored.
export default function SignForm({ kind, onKindChange, unavailable }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<(typeof MESSAGES)[number] | null>(null);

  if (unavailable) {
    return (
      <View style={styles.card}>
        <Text>{t("allies.form.unavailable")}</Text>
      </View>
    );
  }

  const set = (name: keyof Fields) => (value: string) =>
    setFields((current) => ({ ...current, [name]: value }));
  const canSubmit = consent && !sending;
  const isOrg = kind === "organisation";

  const submit = async () => {
    if (!canSubmit) return;
    setMessage(null);
    const parsed = parseEndorsement({
      kind,
      name: fields.name,
      title: fields.title,
      website: fields.website,
      quote: fields.quote,
      contactEmail: fields.email,
      publishConsentVersion: AGREEMENT_CONSENT_VERSION,
      language,
    });
    if (!parsed.ok) {
      setMessage(parsed.error);
      return;
    }
    setSending(true);
    try {
      const response = await fetch("/api/endorse", {
        method: "POST",
        headers: ownRequestHeaders(),
        body: JSON.stringify({ ...parsed.value, website_confirm: trap }),
      });
      if (response.ok) {
        // The signature is stored: nothing of it stays on the screen.
        setFields(EMPTY);
        setConsent(false);
        setTrap("");
        setMessage("allies.form.submitted");
      } else {
        setMessage(await problemOf(response));
      }
    } catch {
      setMessage("allies.form.error");
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.form}>
        <Heading level="h2">{t("allies.form.title")}</Heading>
        <RadioGroup
          label={t("allies.form.kind")}
          value={kind}
          onChange={onKindChange}
          options={[
            { value: "organisation", label: t("allies.form.kindOrg") },
            { value: "person", label: t("allies.form.kindExpert") },
          ]}
        />
        <Field
          label={isOrg ? t("allies.form.orgName") : t("allies.form.personName")}
          value={fields.name}
          onChangeText={set("name")}
          maxLength={120}
          autoComplete={isOrg ? "off" : "name"}
          autoFocus
          editable={!sending}
        />
        <Field
          label={isOrg ? t("allies.form.sector") : t("allies.form.personTitle")}
          optional
          value={fields.title}
          onChangeText={set("title")}
          maxLength={120}
          editable={!sending}
        />
        <Field
          label={t("allies.form.website")}
          optional
          hint={t("allies.form.websiteHint")}
          value={fields.website}
          onChangeText={set("website")}
          maxLength={300}
          inputMode="url"
          autoComplete="url"
          editable={!sending}
        />
        <Field
          label={t("allies.form.quote")}
          value={fields.quote}
          onChangeText={set("quote")}
          maxLength={280}
          multiline
          editable={!sending}
        />
        <Field
          label={t("allies.form.email")}
          hint={t("allies.form.emailHint")}
          value={fields.email}
          onChangeText={set("email")}
          maxLength={254}
          inputMode="email"
          autoComplete="email"
          editable={!sending}
        />
        <Checkbox checked={consent} onChange={setConsent} label={AGREEMENT_CONSENT[language]} />
        {Platform.OS === "web" ? (
          <View aria-hidden style={styles.honeypot}>
            {createElement("input", {
              type: "text",
              name: "website_confirm",
              tabIndex: -1,
              autoComplete: "off",
              "aria-label": t("join.honeypot"),
              value: trap,
              onChange: (event: ChangeEvent<HTMLInputElement>) => setTrap(event.target.value),
            })}
          </View>
        ) : null}
        <View style={styles.submitRow}>
          <Enabled enabled={canSubmit}>
            <Button
              label={sending ? t("allies.form.sending") : t("allies.form.submit")}
              disabled={!canSubmit}
              onPress={() => void submit()}
            />
          </Enabled>
          {/* Hidden, not removed, once the box is ticked: on a phone it wraps under the button,
              and the form must not change height when the box is cleared after a signature. */}
          <Text variant="caption" aria-hidden={consent} style={styles.hint(consent)}>
            {t("allies.form.consentHint")}
          </Text>
        </View>
        <Reserve
          candidates={MESSAGES.map((key) => (
            <Text key={key} style={styles.message(false)}>
              {t(key)}
            </Text>
          ))}
        >
          {message ? (
            <Text
              role={message === "allies.form.submitted" ? "status" : "alert"}
              style={styles.message(message === "allies.form.submitted")}
            >
              {t(message)}
            </Text>
          ) : null}
        </Reserve>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
  },
  form: {
    width: "100%",
    maxWidth: 640,
    gap: theme.space.s4,
  },
  // Out of sight and out of reach, but present for a bot that fills every field.
  honeypot: {
    position: "absolute",
    left: -10000,
    width: 1,
    height: 1,
    overflow: "hidden",
  },
  submitRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.space.s3,
  },
  hint: (consent: boolean) => ({
    _web: { visibility: consent ? "hidden" : "visible" },
  }),
  message: (sent: boolean) => ({
    fontWeight: "600",
    color: sent ? theme.tones.good.ink : theme.tones.bad.ink,
  }),
}));

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import SectionHead from "@/components/layout/SectionHead";
import Button from "@/components/ui/Button";
import Enabled from "@/features/supporters/components/Enabled";

import { useReviewAction } from "../useReviewAction";
import Field from "./Field";
import StatusLine from "./StatusLine";

// The sign-in. The server answers every refusal the same way (a wrong password, an address it does
// not know, a locked or disabled account), and so does this: one sentence.
export default function LoginScreen() {
  const { t } = useTranslation();
  const { run, enabled, busy, message } = useReviewAction();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const ready = enabled && email.trim() !== "" && password !== "";
  const submit = () => {
    if (ready) void run({ action: "login", email, password });
  };

  return (
    <Page>
      <View>
        <SectionHead level="h1" title={t("review.login.title")} lead={t("review.login.lead")} />
        <View style={styles.card}>
          <Field
            label={t("review.login.email")}
            value={email}
            onChange={setEmail}
            enabled={!busy}
            inputMode="email"
            autoComplete="email"
            maxLength={254}
          />
          <Field
            label={t("review.login.password")}
            value={password}
            onChange={setPassword}
            enabled={!busy}
            autoComplete="current-password"
            secureTextEntry
            returnKeyType="go"
            onSubmitEditing={submit}
            maxLength={500}
          />
          <Enabled enabled={ready}>
            <Button label={t("review.login.submit")} disabled={!ready} onPress={submit} />
          </Enabled>
          {/* Under the button: its room is that of the longest answer, and blank space belongs
              at the bottom of the card, not between the fields. */}
          <StatusLine message={message} />
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    width: "100%",
    maxWidth: 520,
    padding: theme.layout.panelPad,
    gap: theme.space.s4,
  },
}));

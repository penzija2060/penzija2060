import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import CopyButton from "@/components/ui/CopyButton";
import Text from "@/components/ui/Text";
import { mailto } from "@/lib/contact";

import InfoCard from "./InfoCard";

// "Found a mistake?": the address to write to, as a mail link and a copy button (not everyone has a
// mail program). The log above it is where a correction lands. With no address configured it says
// "Contact" and no more: never a placeholder.
export default function MistakeCard({ contactEmail }: { contactEmail: string | null }) {
  const { t } = useTranslation();

  return (
    <InfoCard title={t("about.mistakeTitle")} anchor="greska" size="small">
      <Text style={styles.text}>{t("about.mistakeText")}</Text>
      {contactEmail ? (
        <View style={styles.contact}>
          <Link href={mailto(contactEmail, t("about.mistakeSubject")) as Href} asChild>
            <Pressable role="link" style={styles.link}>
              <Text variant="label" style={styles.address}>
                {contactEmail}
              </Text>
            </Pressable>
          </Link>
          <CopyButton value={contactEmail} />
        </View>
      ) : (
        <Text variant="label">{t("about.contact")}</Text>
      )}
    </InfoCard>
  );
}

const styles = StyleSheet.create((theme) => ({
  text: {
    color: theme.colors.body,
  },
  contact: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: theme.space.s3,
  },
  link: {
    minHeight: 32,
    justifyContent: "center",
    flexShrink: 1,
  },
  address: {
    color: theme.colors.primary,
    _web: { textDecorationLine: "underline", cursor: "pointer", overflowWrap: "anywhere" },
  },
}));

import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import UpdatedLine from "@/components/ui/UpdatedLine";
import SourceList from "@/features/recipe/components/SourceList";
import { UPDATED as SOURCES_UPDATED } from "@/features/sources/data/sources";
import { useLanguage } from "@/i18n/provider";

import { FAQ, faqAnswer, UPDATED } from "../data/faq";

// React Native's `Role` type lacks "paragraph"; React Native Web renders it as a real <p>.
const PARAGRAPH = "paragraph" as ComponentProps<typeof Text>["role"];

// /prasanja: the questions people ask, each a card with its question (h2), the answer and the
// sources under it. Each card carries the entry's id, so a question can be linked
// (`/prasanja#clen-120`). Everything is static: nothing loads after the server's HTML.
export default function FaqScreen() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <Page>
      <View style={styles.head}>
        <Heading level="h1">{t("faq.title")}</Heading>
        <Text style={styles.lead}>{t("faq.lead")}</Text>
      </View>
      <View style={styles.list}>
        {FAQ.map((entry) => (
          <View key={entry.id} nativeID={entry.id} style={styles.card}>
            <Heading level="h3" aria-level={2}>
              {entry.question[language]}
            </Heading>
            <Text role={PARAGRAPH} style={styles.answer}>
              {faqAnswer(entry, language)}
            </Text>
            <SourceList ids={entry.sourceIds} />
          </View>
        ))}
      </View>
      <UpdatedLine dates={[UPDATED, SOURCES_UPDATED]} />
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  head: {
    maxWidth: 760,
    gap: theme.space.s3,
  },
  lead: {
    ...theme.typography.lead,
    color: theme.colors.body,
  },
  // Cards: 16 apart (spec section 6), one column at every width: a question and its answer read
  // as one run of text.
  list: {
    maxWidth: 860,
    gap: theme.space.s4,
  },
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s3,
  },
  answer: {
    maxWidth: theme.layout.measure,
    color: theme.colors.body,
  },
}));

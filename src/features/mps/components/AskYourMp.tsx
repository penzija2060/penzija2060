import { Link, type Href } from "expo-router";
import { createElement } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Button from "@/components/ui/Button";
import CopyButton from "@/components/ui/CopyButton";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import TextLink from "@/components/ui/TextLink";
import { useFormat } from "@/i18n/format";
import { useLocalize } from "@/i18n/localize";
import { useLanguage } from "@/i18n/provider";
import { PRATENICI_OFFICES, PRATENICI_OFFICES_DATE } from "@/lib/links";

import { MPS_SOURCE_ID } from "@/features/sources/utils/usage";
import { sourceById } from "@/features/sources/data/sources";

import { MP_LETTER } from "../data/letter";

// React Native Web renders `href` as an anchor and reads `hrefAttrs` for its target and rel (see
// ExternalButton). The offices are another site: they open in a new tab.
const NEW_TAB: object = { hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } };

// "Прашај го твојот пратеник": what a visitor does about it. The template letter (in the language
// of the page, with its square brackets to fill in), a button that copies it, and a link to the
// contact offices on pratenici.mk, where the visitor finds the member that sits in their town.
export default function AskYourMp() {
  const { t } = useTranslation();
  const { date } = useFormat();
  const language = useLanguage();
  const localize = useLocalize();
  const subject = localize(MP_LETTER.subject);
  const body = localize(MP_LETTER.body);
  const addresses = sourceById(MPS_SOURCE_ID);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.copy}>
          {/* An h2 for the outline (the page's only other heading is its h1) set as the card's h3. */}
          <Heading level="h3" aria-level={2}>
            {t("mps.askTitle")}
          </Heading>
          <Text variant="caption">{t("mps.askIntro", { date: date(PRATENICI_OFFICES_DATE) })}</Text>
          {addresses ? (
            <>
              <Text variant="caption">
                {t("mps.addressesFrom", { date: date(addresses.checkedOn) })}
              </Text>
              <TextLink href={`/izvori#${MPS_SOURCE_ID}`} label={localize(addresses.title)} quiet />
            </>
          ) : null}
        </View>
        <Link href={PRATENICI_OFFICES[language] as Href} asChild>
          <Button label={t("mps.findYourMp")} icon="external" {...NEW_TAB} />
        </Link>
      </View>

      <View style={styles.letter}>
        {Platform.OS === "web" ? (
          // <details> is the browser's own disclosure: it works before the page's script has
          // loaded. It is not a React Native component, so what goes in it is.
          createElement(
            "details",
            null,
            createElement(
              "summary",
              null,
              <Text variant="label" style={styles.summary}>
                {t("mps.letterTitle")}
              </Text>,
            ),
            <Letter subject={subject} body={body} />,
          )
        ) : (
          <Letter subject={subject} body={body} />
        )}
        <CopyButton size="md" label={t("mps.copyLetter")} value={`${subject}\n\n${body}`} />
      </View>
    </View>
  );
}

function Letter({ subject, body }: { subject: string; body: string }) {
  return (
    <View style={styles.paper}>
      <Text variant="strong">{subject}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s5,
  },
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.space.s4,
  },
  copy: {
    flexShrink: 1,
    minWidth: 0,
    flexBasis: 480,
    gap: theme.space.s2,
  },
  letter: {
    gap: theme.space.s4,
  },
  summary: {
    color: theme.colors.primary,
    _web: { cursor: "pointer" },
  },
  paper: {
    marginTop: theme.space.s2,
    gap: theme.space.s3,
    padding: theme.layout.pad,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
    _web: { cursor: "auto" },
  },
  // The letter's own line breaks stay: it is a letter, not a paragraph.
  body: {
    color: theme.colors.body,
  },
}));

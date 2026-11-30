import { Link, useLocalSearchParams, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import SectionHead from "@/components/layout/SectionHead";
import BrandNumber from "@/components/ui/BrandNumber";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";
import { MAPAS_FUND_CHECK } from "@/lib/links";

import { downloadNumberCard } from "../utils/numberCard";
import { numberSizes } from "../utils/numberSize";
import ExternalButton from "./ExternalButton";

type Props = {
  // The supporter's number, or null when the manage token is unknown or the pledge was deleted.
  number: number | null;
  // Set when the maintainer has configured the Viber community link.
  viberUrl?: string;
};

type Step = { key: string; title: string; text: string; action?: ReactNode };

// Shown after the confirmation button: the number, then what to do next in order of usefulness.
// The address holds the manage token (`m`); the delete link at the foot carries it on.
export default function WelcomeScreen({ number: supporterNumber, viberUrl }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const format = useFormat();
  const params = useLocalSearchParams<{ m?: string }>();
  const manageToken = typeof params.m === "string" ? params.m : "";
  // The number card is drawn when the button is pressed, in this browser (see numberCard.ts).
  const [card, setCard] = useState<"idle" | "drawing" | "failed">("idle");

  if (supporterNumber === null) {
    return (
      <Page>
        <View>
          <SectionHead level="h1" title={t("app.brand")} lead={t("join.invalid")} />
          <Link href={localizedHref("/", language) as Href} asChild>
            <Button label={t("notFound.home")} />
          </Link>
        </View>
      </Page>
    );
  }

  const shown = format.number(supporterNumber);
  const saveCard = () => {
    setCard("drawing");
    downloadNumberCard(supporterNumber, language).then(
      () => setCard("idle"),
      () => setCard("failed"),
    );
  };
  const steps: Step[] = [
    {
      key: "mp",
      title: t("join.welcome.mp"),
      text: t("join.welcome.mpText"),
      action: (
        <Link href={localizedHref("/pratenici", language) as Href} asChild>
          <Button size="sm" label={t("join.welcome.mpCta")} />
        </Link>
      ),
    },
    {
      // The button is in the server HTML like the others: nothing may appear after first paint. A
      // press before the page's script has run does nothing; the image takes a moment to draw.
      key: "share",
      title: t("join.welcome.share"),
      text: t("join.welcome.shareText", { number: shown }),
      action: (
        <View style={styles.cardAction}>
          <Button
            size="sm"
            label={t("join.welcome.download")}
            disabled={card === "drawing"}
            onPress={saveCard}
          />
          {card === "failed" ? (
            <Text role="alert" variant="caption" style={styles.cardProblem}>
              {t("common.error")}
            </Text>
          ) : null}
        </View>
      ),
    },
    ...(viberUrl
      ? [
          {
            key: "viber",
            title: t("join.welcome.viber"),
            text: t("join.welcome.viberText"),
            action: <ExternalButton href={viberUrl} label={t("join.welcome.viberCta")} />,
          },
        ]
      : []),
    {
      key: "fund",
      title: t("join.welcome.fund"),
      text: t("join.welcome.fundText"),
      action: <ExternalButton href={MAPAS_FUND_CHECK} label={t("join.welcome.fundCta")} />,
    },
  ];

  return (
    <Page>
      <View style={styles.center}>
        <Chip label={t("join.welcome.title")} tone="good" />
        <BrandNumber size={numberSizes(supporterNumber)} style={styles.number} aria-hidden>
          {`#${shown}`}
        </BrandNumber>
        <Heading level="h1" style={styles.title}>
          {t("join.welcome.number", { number: shown })}
        </Heading>
        <Text style={styles.lead}>{t("join.welcome.text")}</Text>
        <View style={styles.next}>
          <Heading level="h2" style={styles.nextTitle}>
            {t("join.welcome.nextTitle")}
          </Heading>
          {steps.map(({ key, title, text, action }) => (
            <View key={key} style={styles.step}>
              <View style={styles.stepCopy}>
                <Text variant="strong">{title}</Text>
                <Text variant="caption">{text}</Text>
              </View>
              {action}
            </View>
          ))}
        </View>
        {manageToken ? (
          <Link
            href={
              `${localizedHref("/odjavi", language)}?m=${encodeURIComponent(manageToken)}` as Href
            }
          >
            <View style={styles.delete}>
              <Text variant="small" style={styles.deleteText}>
                {t("join.unsubscribe.title")}
              </Text>
            </View>
          </Link>
        ) : null}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  center: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    alignItems: "center",
    gap: theme.space.s4,
  },
  // The size, the line height and the letter-spacing are `numberSizes`'s: 96 px on desktop and
  // 72 px on phones, less for a number with more digits.
  number: {
    textAlign: "center",
  },
  title: {
    ...theme.typography.h2,
    textAlign: "center",
  },
  lead: {
    ...theme.typography.lead,
    color: theme.colors.body,
    textAlign: "center",
  },
  next: {
    ...theme.surfaces.card,
    width: "100%",
    gap: theme.space.s3,
    padding: theme.space.s5,
  },
  nextTitle: {
    ...theme.typography.h3,
  },
  step: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.space.s3,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.soft,
  },
  stepCopy: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 240,
    gap: 2,
  },
  cardAction: {
    gap: theme.space.s2,
    alignItems: "flex-start",
  },
  cardProblem: {
    color: theme.tones.bad.ink,
    fontWeight: "600",
  },
  delete: {
    minHeight: 44,
    justifyContent: "center",
  },
  deleteText: {
    textDecorationLine: "underline",
  },
}));

import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import TextLink from "@/components/ui/TextLink";
import { useFormat } from "@/i18n/format";

import { PRIVACY_UPDATED } from "../data/privacy";
import BulletList from "./BulletList";
import InfoCard from "./InfoCard";

// The order of the lists below is the order the page states them in.
const STORED = [
  "email",
  "hmac",
  "consent",
  "language",
  "source",
  "timestamps",
  "number",
  "tokens",
] as const;
const ENDORSEMENTS = [
  "name",
  "role",
  "website",
  "quote",
  "contact",
  "consent",
  "review",
  "timestamps",
] as const;
const ENDORSEMENT_RETENTION = ["pending", "rejected", "approved"] as const;
const RETENTION = ["pending", "confirmed", "deleted", "rateLimit", "review"] as const;

// /privatnost: promises the code keeps, in the order a supporter meets them: what is stored, what
// is stored about an organisation or an expert who signs, where it lives, the rate limit, how
// long, what deletion removes, that nothing tracks, the public table of MPs, who to ask. Static
// text in both languages, nothing loaded later; the repository is public, so every line can be
// checked against the code.
export default function PrivacyScreen() {
  const { t } = useTranslation();
  const { date } = useFormat();

  return (
    <Page>
      <View style={styles.head}>
        <Heading level="h1">{t("privacy.title")}</Heading>
        <Text style={styles.lead}>{t("privacy.intro")}</Text>
      </View>
      <View style={styles.cards}>
        <InfoCard title={t("privacy.storedTitle")} size="small">
          <Text style={styles.body}>{t("privacy.storedIntro")}</Text>
          <BulletList items={STORED.map((key) => t(`privacy.stored.${key}`))} />
          <Text style={styles.body}>{t("privacy.storedNever")}</Text>
        </InfoCard>
        <InfoCard title={t("privacy.endorsementsTitle")} size="small">
          <Text style={styles.body}>{t("privacy.endorsementsIntro")}</Text>
          <BulletList items={ENDORSEMENTS.map((key) => t(`privacy.endorsements.${key}`))} />
          <Text style={styles.body}>{t("privacy.endorsementsPublic")}</Text>
          <BulletList
            items={ENDORSEMENT_RETENTION.map((key) => t(`privacy.endorsementsRetention.${key}`))}
          />
        </InfoCard>
        <InfoCard title={t("privacy.whereTitle")} size="small">
          <Text style={styles.body}>{t("privacy.whereText")}</Text>
        </InfoCard>
        <InfoCard title={t("privacy.rateLimitTitle")} size="small">
          <Text style={styles.body}>{t("privacy.rateLimitText")}</Text>
        </InfoCard>
        <InfoCard title={t("privacy.retentionTitle")} size="small">
          <BulletList items={RETENTION.map((key) => t(`privacy.retention.${key}`))} />
        </InfoCard>
        <InfoCard title={t("privacy.deletionTitle")} size="small">
          <Text style={styles.body}>{t("privacy.deletionText")}</Text>
        </InfoCard>
        <InfoCard title={t("privacy.noTrackingTitle")} size="small">
          <Text style={styles.body}>{t("privacy.noTrackingText")}</Text>
        </InfoCard>
        <InfoCard title={t("privacy.mpsTitle")} size="small">
          <Text style={styles.body}>{t("privacy.mpsText")}</Text>
          <TextLink href="/pratenici" label={t("privacy.mpsLink")} />
        </InfoCard>
        <InfoCard title={t("privacy.contactTitle")} size="small">
          <Text style={styles.body}>{t("privacy.contactText")}</Text>
          <TextLink href="/za-nas" label={t("nav.about")} />
        </InfoCard>
        <Text variant="small">{t("privacy.updated", { date: date(PRIVACY_UPDATED) })}</Text>
      </View>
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
  // A column of cards at a reading width, 16 apart (spec section 6).
  cards: {
    maxWidth: 760,
    gap: theme.space.s4,
  },
  body: {
    color: theme.colors.body,
  },
}));

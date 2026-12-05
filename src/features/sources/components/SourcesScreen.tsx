import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import Heading from "@/components/ui/Heading";
import SiteLink from "@/components/ui/SiteLink";
import Text from "@/components/ui/Text";
import TextLink from "@/components/ui/TextLink";
import { useFormat } from "@/i18n/format";
import { useLocalize } from "@/i18n/localize";
import { useLanguage } from "@/i18n/provider";
import { isWebAddress } from "@/lib/webAddress";

import { SOURCES, type Source } from "../data/sources";
import { sortSources } from "../utils/order";
import { sourceUsage } from "../utils/usage";

// /izvori: every source the site cites, by publisher. Each card is an anchor (`/izvori#<id>`, which
// the step cards and the list of assumptions link to) with the full title, the publisher, the
// address, the day it was checked and the pages that cite it. Static: the registry is typed data.
export default function SourcesScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const sources = sortSources(SOURCES, language);

  return (
    <Page>
      <View style={styles.head}>
        <Heading level="h1">{t("sources.title")}</Heading>
        <Text style={styles.lead}>{t("sources.intro")}</Text>
        <Text variant="caption">{t("sources.count", { count: sources.length })}</Text>
      </View>
      <View style={styles.list}>
        {sources.map((source) => (
          <SourceCard key={source.id} source={source} />
        ))}
      </View>
    </Page>
  );
}

function SourceCard({ source }: { source: Source }) {
  const { t } = useTranslation();
  const { date } = useFormat();
  const localize = useLocalize();
  const title = localize(source.title);
  const usage = sourceUsage(source.id);

  return (
    <View nativeID={source.id} style={styles.card}>
      <View style={styles.titles}>
        <Text role="heading" aria-level={2} variant="strong" style={styles.title}>
          {title}
        </Text>
        <Text variant="caption">{`${t("sources.publisher")}: ${source.publisher}`}</Text>
      </View>
      <View style={styles.where}>
        <SiteLink url={source.url} label={t("sources.open")} description={title} />
        {/* The address itself, so it can be read and copied; a repository path is already shown
            as it is by the link above. */}
        {isWebAddress(source.url) ? (
          <Text variant="mono" style={styles.url}>
            {source.url}
          </Text>
        ) : null}
        <Text variant="mono" style={styles.checked}>
          {t("sources.checkedOn", { date: date(source.checkedOn) })}
        </Text>
      </View>
      {usage.length > 0 ? (
        <View style={styles.used}>
          <Text variant="small">{t("sources.usedOn")}</Text>
          <View role="list" style={styles.usedLinks}>
            {usage.map(({ href, label }) => (
              <View key={href} role="listitem">
                <TextLink href={href} label={localize(label)} />
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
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
  // A column at a reading width: sorted down, it reads from A to Z.
  list: {
    maxWidth: 860,
    gap: theme.space.s4,
  },
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s3,
  },
  titles: {
    gap: theme.space.s1,
  },
  // The title is the card's heading at the size of the text around it, in bold.
  title: {
    fontWeight: "700",
  },
  where: {
    gap: theme.space.s1,
  },
  url: {
    color: theme.colors.muted,
    _web: { overflowWrap: "anywhere" },
  },
  checked: {
    color: theme.colors.muted,
  },
  used: {
    gap: theme.space.s1,
  },
  usedLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: theme.space.s4,
  },
}));

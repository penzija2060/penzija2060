import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import UpdatedLine from "@/components/ui/UpdatedLine";
import { UPDATED as SOURCES_UPDATED } from "../data/sources";
import CopyButton from "@/components/ui/CopyButton";
import Heading from "@/components/ui/Heading";
import SiteLink from "@/components/ui/SiteLink";
import Text from "@/components/ui/Text";
import TextLink from "@/components/ui/TextLink";
import { useFormat } from "@/i18n/format";
import { useLocalize } from "@/i18n/localize";
import { useLanguage } from "@/i18n/provider";
import { displayHost, isWebAddress } from "@/lib/webAddress";
import { scaleSizes, tracking } from "@/theme/responsive";

import { SOURCES, type Source } from "../data/sources";
import { sortSources } from "../utils/order";
import { sourceUsage } from "../utils/usage";

const TITLE_SIZE = { xs: 20, lg: 20 } as const;

// /izvori: every source the site cites, by publisher. Each card is an anchor (`/izvori#<id>`, which
// the step cards and the list of assumptions link to) with the full title, the publisher, a link
// that opens the source with the host it is on and a button that copies the full address (nobody
// reads a percent-encoded path), the day it was checked and the pages that cite it. Static: the
// registry is typed data.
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
      <UpdatedLine dates={[SOURCES_UPDATED]} />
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
        <Heading level="h3" aria-level={2} style={styles.title}>
          {title}
        </Heading>
        <Text variant="caption">{`${t("sources.publisher")}: ${source.publisher}`}</Text>
      </View>
      <View style={styles.where}>
        <View style={styles.address}>
          <SiteLink url={source.url} label={t("sources.open")} description={title} />
          {/* The host, so the reader knows where the link goes, and the full address for the
              clipboard; a repository path is already shown as it is by the link above. */}
          {isWebAddress(source.url) ? (
            <>
              <Text variant="mono" style={styles.host}>
                {displayHost(source.url)}
              </Text>
              <CopyButton value={source.url} label={t("sources.copyAddress")} />
            </>
          ) : null}
        </View>
        <Text variant="mono" style={styles.host}>
          <Text variant="mono" style={styles.host}>{`${t("sources.address")}: `}</Text>
          <Text variant="mono" style={styles.host}>
            {source.url}
          </Text>
        </Text>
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
  // The card's heading, at 20 px at every width so it is found when scanning sixty cards (the h3
  // token grows to 24 on desktop, too big for a card). Unistyles merges breakpoint objects key by
  // key, so every breakpoint the heading sets is set here too.
  title: {
    fontSize: TITLE_SIZE,
    lineHeight: scaleSizes(TITLE_SIZE, 1.25),
    letterSpacing: tracking(TITLE_SIZE, 0),
  },
  where: {
    gap: theme.space.s1,
  },
  address: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: theme.space.s3,
    rowGap: theme.space.s1,
  },
  host: {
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

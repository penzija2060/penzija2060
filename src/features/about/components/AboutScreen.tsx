import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import UpdatedLine from "@/components/ui/UpdatedLine";
import { UPDATED as CHANGELOG_UPDATED } from "../data/changelog";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import TextLink from "@/components/ui/TextLink";

import type { AboutData } from "../loader";
import Changelog from "./Changelog";
import FounderCard from "./FounderCard";
import FundingCard from "./FundingCard";
import InfoCard from "./InfoCard";
import LicenceCard from "./LicenceCard";
import MistakeCard from "./MistakeCard";

// /za-nas, the site's accountability layer: who runs it, how it is funded, what it does with an
// email, every correction, and where to write. Two columns from `lg` (the funding, the email and
// the log; the founding group, the licence and the mistake card), one column below. The page is
// the loader's two public settings and static text: it holds nothing that loads later.
export default function AboutScreen({ data }: { data: AboutData }) {
  const { t } = useTranslation();

  return (
    <Page>
      <View style={styles.head}>
        <Heading level="h1">{t("about.title")}</Heading>
        <Text style={styles.lead}>{t("about.lead")}</Text>
        <TextLink href="/prasanja" label={t("faq.homeLink")} />
      </View>
      <View style={styles.columns}>
        <View style={styles.main}>
          <FundingCard />
          <InfoCard title={t("about.emailTitle")}>
            <Text style={styles.body}>{t("about.emailText")}</Text>
          </InfoCard>
          <Changelog />
        </View>
        <View style={styles.side}>
          <FounderCard contactEmail={data.contactEmail} />
          <LicenceCard repositoryUrl={data.repositoryUrl} />
          <MistakeCard contactEmail={data.contactEmail} />
        </View>
      </View>
      <UpdatedLine dates={[CHANGELOG_UPDATED]} />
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
  // Side by side from `lg`; the basis stays `auto` while they stack, because a zero basis in a
  // column collapses them.
  columns: {
    flexDirection: { xs: "column", lg: "row" },
    alignItems: { xs: "stretch", lg: "flex-start" },
    // Between cards, and between the columns: 16 (spec section 6).
    gap: theme.space.s4,
  },
  main: {
    flexGrow: 1.3,
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
    gap: theme.space.s4,
  },
  side: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
    gap: theme.space.s4,
  },
  body: {
    color: theme.colors.body,
  },
}));

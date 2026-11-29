import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import SectionHead from "@/components/layout/SectionHead";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";

import type { PathData } from "../types";
import DemandCards from "./DemandCards";
import DoNow from "./DoNow";
import Lanes from "./Lanes";
import LawCards from "./LawCards";

// /patot: what we do, in order, and where we are. The title and the date of the last update, the
// milestones in two lanes, the demands in two cards, how citizens propose a law, and what a visitor
// can do now. Everything is in the server HTML (the loader's data); only the join form waits for
// the page's script, and it is built to take no room that is not already there.
export default function PathScreen({ data }: { data: PathData }) {
  const { t } = useTranslation();
  const { date } = useFormat();

  return (
    <Page>
      <View style={styles.top}>
        <View style={styles.head}>
          <Heading level="h1">{t("path.title")}</Heading>
          <Text style={styles.lead}>{t("path.intro")}</Text>
          {data.updatedAt ? (
            <Text variant="mono" style={styles.updated}>
              {t("path.updated", { date: date(data.updatedAt) })}
            </Text>
          ) : null}
          {data.isSample ? <Text variant="small">{t("home.sampleData")}</Text> : null}
        </View>
        <Lanes milestones={data.milestones} />
      </View>
      <View>
        <SectionHead title={t("path.demandsTitle")} />
        <DemandCards demands={data.demands} />
      </View>
      <LawCards />
      <DoNow join={data.join} />
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Title to content: 32 (spec section 6).
  top: {
    gap: theme.space.s6,
  },
  head: {
    maxWidth: 760,
    gap: theme.space.s3,
  },
  lead: {
    ...theme.typography.lead,
    color: theme.colors.body,
  },
  updated: {
    color: theme.colors.muted,
  },
}));

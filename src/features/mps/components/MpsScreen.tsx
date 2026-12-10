import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import UpdatedLine from "@/components/ui/UpdatedLine";
import { UPDATED as LETTER_UPDATED } from "../data/letter";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";

import type { MpsData } from "../types";
import { parties } from "../utils/parties";
import { lastLetter, onRecord, tally } from "../utils/tally";
import AskYourMp from "./AskYourMp";
import DownloadLink from "./DownloadLink";
import MpTable from "./MpTable";
import PartyFilter from "./PartyFilter";
import Tally from "./Tally";

// /pratenici: where each of the 120 members stands on the five demands. The tiles and the line
// under the chips count everybody; the table is the filtered list. Everything is in the server
// HTML (the loader's data) and nothing on the page changes after it has loaded: the filter is a
// link, so choosing a party is a new page.
export default function MpsScreen({ data }: { data: MpsData }) {
  const { t } = useTranslation();
  const counts = tally(data.rows);
  const answered = onRecord(counts);
  const shown = data.party ? data.rows.filter((row) => row.party === data.party) : data.rows;
  const letterSentAt = lastLetter(data.rows);

  return (
    <Page>
      <View style={styles.top}>
        <View style={styles.head}>
          <Heading level="h1">{t("mps.title")}</Heading>
          <Text style={styles.lead}>{t("mps.intro")}</Text>
          {data.isSample ? <Text variant="small">{t("mps.sample")}</Text> : null}
        </View>
        <Tally counts={counts} letterSentAt={letterSentAt} />
        <View style={styles.list}>
          <PartyFilter parties={parties(data.rows)} current={data.party} />
          <Text variant="caption">
            {answered > 0 ? t("mps.onRecord", { count: answered }) : t("mps.noneYet")}
          </Text>
          {/* True of every row while no letter has gone out, so said once here, not per row. */}
          {letterSentAt === undefined ? (
            <Text variant="caption">{t("mps.noLetterYet")}</Text>
          ) : null}
          <MpTable rows={shown} />
          <DownloadLink party={data.party} />
        </View>
      </View>
      <AskYourMp />
      <UpdatedLine dates={[LETTER_UPDATED]} />
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  // The title, the four tiles and the table belong together: closer than two sections are.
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
  list: {
    gap: theme.space.s3,
  },
}));

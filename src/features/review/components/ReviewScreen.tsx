import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import SectionHead from "@/components/layout/SectionHead";
import Button from "@/components/ui/Button";
import Enabled from "@/features/supporters/components/Enabled";

import type { ReviewData } from "../types";
import { useReviewAction } from "../useReviewAction";
import Counts from "./Counts";
import MpPositions from "./MpPositions";
import PendingEndorsements from "./PendingEndorsements";
import RoadmapEditor from "./RoadmapEditor";
import StatusLine from "./StatusLine";

type Props = { data: Extract<ReviewData, { state: "review" }> };

// The private tool: the counts, the signatures waiting, the roadmap statuses and the MPs. Every
// write is recorded under the name of the account that is signed in.
export default function ReviewScreen({ data }: Props) {
  const { t } = useTranslation();
  const { run, enabled, message } = useReviewAction();

  return (
    <Page>
      <View style={styles.stack}>
        <View>
          <SectionHead
            level="h1"
            title={t("review.title")}
            lead={t("review.signedInAs", { name: data.reviewer.name })}
            aside={
              <Enabled enabled={enabled}>
                <Button
                  label={t("review.logout")}
                  variant="secondary"
                  size="sm"
                  disabled={!enabled}
                  onPress={() => void run({ action: "logout" })}
                />
              </Enabled>
            }
          />
          <StatusLine message={message} />
        </View>
        <Counts counts={data.counts} />
        <PendingEndorsements pending={data.pending} />
        <RoadmapEditor items={data.roadmap} />
        <MpPositions mps={data.mps} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  stack: {
    gap: theme.space.s7,
  },
}));

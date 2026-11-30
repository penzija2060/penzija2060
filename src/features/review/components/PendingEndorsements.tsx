import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import RadioGroup from "@/components/ui/RadioGroup";
import SiteLink from "@/components/ui/SiteLink";
import Text from "@/components/ui/Text";
import { REJECT_REASONS, type RejectReason } from "@/features/allies/types";
import Enabled from "@/features/supporters/components/Enabled";
import { useFormat } from "@/i18n/format";

import type { ReviewEndorsement } from "../types";
import { useReviewAction } from "../useReviewAction";
import Field from "./Field";
import StatusLine from "./StatusLine";

type Section = ReturnType<typeof useReviewAction>;

// Where the page lands after a decision: the top of this section, with the next signature below.
const ANCHOR = "pending";

// The signatures that wait for a decision, oldest first. Approving needs a recorded way it was
// verified; rejecting needs a reason from the list. A decision is final.
export default function PendingEndorsements({ pending }: { pending: ReviewEndorsement[] }) {
  const { t } = useTranslation();
  const section = useReviewAction();

  return (
    <View nativeID={ANCHOR} style={styles.section}>
      <Heading level="h2">{t("review.endorsements.title")}</Heading>
      <Text style={styles.lead}>{t("review.endorsements.lead")}</Text>
      <StatusLine message={section.message} />
      {pending.length === 0 ? (
        <Text>{t("review.endorsements.none")}</Text>
      ) : (
        <View style={styles.list}>
          {pending.map((endorsement) => (
            <Pending key={endorsement.id} endorsement={endorsement} section={section} />
          ))}
        </View>
      )}
    </View>
  );
}

function Pending({ endorsement, section }: { endorsement: ReviewEndorsement; section: Section }) {
  const { t } = useTranslation();
  const { date } = useFormat();
  const { run, enabled } = section;
  const [verifiedHow, setVerifiedHow] = useState("");
  const [reason, setReason] = useState<RejectReason | "">("");

  const approve = () => {
    if (!enabled || verifiedHow.trim() === "") return;
    void run(
      { action: "decideEndorsement", id: endorsement.id, decision: "approved", verifiedHow },
      { anchor: ANCHOR },
    );
  };
  const reject = () => {
    if (!enabled || reason === "") return;
    void run(
      { action: "decideEndorsement", id: endorsement.id, decision: "rejected", reason },
      { anchor: ANCHOR },
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.facts}>
        <Heading level="h3">{endorsement.name}</Heading>
        <Chip
          label={
            endorsement.kind === "organisation"
              ? t("review.endorsements.kindOrg")
              : t("review.endorsements.kindPerson")
          }
        />
        {endorsement.title ? <Text>{endorsement.title}</Text> : null}
        {endorsement.website ? <SiteLink url={endorsement.website} /> : null}
        {endorsement.quote ? <Text style={styles.quote}>{endorsement.quote}</Text> : null}
        <Text variant="caption">
          {endorsement.contactEmail
            ? t("review.endorsements.contact", { email: endorsement.contactEmail })
            : t("review.endorsements.noContact")}
        </Text>
        <Text variant="caption">
          {t("review.endorsements.signed", { date: date(endorsement.signedAt) })}
        </Text>
      </View>

      <View style={styles.decision}>
        <Field
          label={t("review.endorsements.verifiedHow")}
          hint={t("review.endorsements.verifiedHowHelp")}
          value={verifiedHow}
          onChange={setVerifiedHow}
          enabled={enabled}
          maxLength={500}
        />
        <Enabled enabled={enabled && verifiedHow.trim() !== ""}>
          <Button
            label={t("review.endorsements.approve")}
            size="sm"
            disabled={!enabled || verifiedHow.trim() === ""}
            onPress={approve}
          />
        </Enabled>
      </View>

      <View style={styles.decision}>
        <RadioGroup
          label={t("review.endorsements.reason")}
          value={reason}
          onChange={setReason}
          options={REJECT_REASONS.map((value) => ({
            value,
            label: t(`allies.rejectReasons.${value}`),
          }))}
        />
        <Enabled enabled={enabled && reason !== ""}>
          <Button
            label={t("review.endorsements.reject")}
            variant="secondary"
            size="sm"
            disabled={!enabled || reason === ""}
            onPress={reject}
          />
        </Enabled>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: {
    gap: theme.space.s4,
  },
  lead: {
    maxWidth: 760,
    color: theme.colors.body,
  },
  list: {
    gap: theme.space.s4,
  },
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s5,
  },
  facts: {
    gap: theme.space.s2,
  },
  quote: {
    fontStyle: "italic",
  },
  decision: {
    maxWidth: 640,
    gap: theme.space.s3,
  },
}));

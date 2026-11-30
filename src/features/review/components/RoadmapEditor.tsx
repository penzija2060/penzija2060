import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Button from "@/components/ui/Button";
import Heading from "@/components/ui/Heading";
import RadioGroup from "@/components/ui/RadioGroup";
import Text from "@/components/ui/Text";
import { statusesFor, statusLabel } from "@/features/roadmap/utils/status";
import Enabled from "@/features/supporters/components/Enabled";
import { useFormat } from "@/i18n/format";
import { isDay } from "@/lib/day";

import type { ReviewRoadmapItem } from "../types";
import { useReviewAction } from "../useReviewAction";
import Field from "./Field";
import StatusLine from "./StatusLine";

type Section = ReturnType<typeof useReviewAction>;

// The id of an item's card: the page lands on it after a save.
const rowId = (key: string) => `roadmap-${key}`;

// The status of every milestone and demand, and a milestone's progress and date. What is saved shows
// on the path page at once. The statuses offered are those of the item's own kind.
export default function RoadmapEditor({ items }: { items: ReviewRoadmapItem[] }) {
  const { t } = useTranslation();
  const section = useReviewAction();

  return (
    <View style={styles.section}>
      <Heading level="h2">{t("review.roadmap.title")}</Heading>
      <Text style={styles.lead}>{t("review.roadmap.lead")}</Text>
      <StatusLine message={section.message} />
      {(["milestone", "demand"] as const).map((kind) => (
        <View key={kind} style={styles.group}>
          <Heading level="h3">
            {kind === "milestone" ? t("review.roadmap.milestones") : t("review.roadmap.demands")}
          </Heading>
          {items
            .filter((item) => item.kind === kind)
            .map((item) => (
              // A saved value is a new row: what was typed is gone, and the row starts from the
              // stored values again.
              <Row
                key={`${item.key}|${item.status}|${item.progress}|${item.date}`}
                item={item}
                section={section}
              />
            ))}
        </View>
      ))}
    </View>
  );
}

function Row({ item, section }: { item: ReviewRoadmapItem; section: Section }) {
  const { t } = useTranslation();
  const { number } = useFormat();
  const { run, fail, enabled } = section;
  const [status, setStatus] = useState(item.status);
  const [progress, setProgress] = useState(item.progress === null ? "" : String(item.progress));
  const [date, setDate] = useState(item.date ?? "");

  // A milestone counts towards a target; a few of them the site counts itself, so a number typed
  // here would change nothing.
  const countsProgress = item.kind === "milestone" && item.target !== null;
  const editsProgress = countsProgress && !item.live;
  const hasDate = item.kind === "milestone";

  const changed =
    status !== item.status ||
    (editsProgress && progress.trim() !== (item.progress === null ? "" : String(item.progress))) ||
    (hasDate && date.trim() !== (item.date ?? ""));

  const save = () => {
    if (!enabled || !changed) return;
    const day = date.trim();
    const count = progress.trim();
    if (hasDate && day !== "" && !isDay(day)) return fail("date_invalid");
    if (editsProgress && count !== "" && !/^\d{1,10}$/.test(count)) return fail("progress_invalid");
    void run(
      {
        action: "setRoadmap",
        key: item.key,
        status,
        ...(editsProgress ? { progress: count === "" ? null : Number(count) } : {}),
        ...(hasDate ? { date: day === "" ? null : day } : {}),
      },
      { anchor: rowId(item.key) },
    );
  };

  return (
    <View nativeID={rowId(item.key)} testID={rowId(item.key)} style={styles.row}>
      <Text variant="strong">{item.title}</Text>
      <RadioGroup
        label={`${item.title}: ${t("review.roadmap.status")}`}
        value={status}
        onChange={setStatus}
        options={statusesFor(item.kind).map((value) => ({
          value,
          label: statusLabel(item.kind, value, "mk"),
        }))}
      />
      {countsProgress || hasDate ? (
        <View style={styles.fields}>
          {editsProgress ? (
            <Field
              label={`${t("review.roadmap.progress", { target: number(item.target ?? 0) })}`}
              value={progress}
              onChange={setProgress}
              enabled={enabled}
              inputMode="numeric"
              maxLength={10}
              width={200}
            />
          ) : null}
          {hasDate ? (
            <Field
              label={t("review.roadmap.date")}
              value={date}
              onChange={setDate}
              enabled={enabled}
              inputMode="numeric"
              maxLength={10}
              placeholder="2026-12-03"
              width={200}
            />
          ) : null}
        </View>
      ) : null}
      {countsProgress && item.live ? (
        <Text variant="small">{t("review.roadmap.liveProgress")}</Text>
      ) : null}
      <Enabled enabled={enabled && changed}>
        <Button
          label={t("review.roadmap.save")}
          size="sm"
          variant="secondary"
          disabled={!enabled || !changed}
          onPress={save}
        />
      </Enabled>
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
  group: {
    gap: theme.space.s3,
  },
  row: {
    ...theme.surfaces.card,
    padding: theme.layout.pad,
    gap: theme.space.s3,
  },
  fields: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.space.s4,
  },
}));

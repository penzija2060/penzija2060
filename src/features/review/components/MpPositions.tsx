import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Button from "@/components/ui/Button";
import Heading from "@/components/ui/Heading";
import RadioGroup from "@/components/ui/RadioGroup";
import Text from "@/components/ui/Text";
import { POSITIONS, type MpRow, type Position } from "@/features/mps/types";
import Enabled from "@/features/supporters/components/Enabled";
import { isDay } from "@/lib/day";
import { isWebAddress } from "@/lib/webAddress";

import { useReviewAction } from "../useReviewAction";
import Field from "./Field";
import StatusLine from "./StatusLine";

// Where the page lands after a position is saved.
const ANCHOR = "mps";

// How many matches the list shows; the rest are one more letter of the name away.
const MATCHES = 8;

const POSITION_KEY = {
  for: "mps.position.for",
  against: "mps.position.against",
  partial: "mps.position.partial",
  no_reply: "mps.position.noReply",
} as const satisfies Record<Position, string>;

// Where each member of the Assembly stands: a search, a position with its date and source, and the
// letter recorded for everyone who has not answered. Every position is a new entry; the history
// stays.
export default function MpPositions({ mps }: { mps: MpRow[] }) {
  const { t } = useTranslation();
  const section = useReviewAction();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();
  const matches =
    needle === ""
      ? []
      : mps.filter((mp) => mp.name.toLowerCase().includes(needle)).slice(0, MATCHES);
  const mp = mps.find((row) => row.id === selected) ?? null;

  return (
    <View nativeID={ANCHOR} style={styles.section}>
      <Heading level="h2">{t("review.mps.title")}</Heading>
      <Text style={styles.lead}>{t("review.mps.lead")}</Text>
      <StatusLine message={section.message} />

      <Letter mps={mps} section={section} />

      <View style={styles.card}>
        <Field
          label={t("review.mps.search")}
          value={query}
          onChange={setQuery}
          maxLength={80}
          enabled={section.enabled}
        />
        {needle !== "" && matches.length === 0 ? <Text>{t("review.mps.none")}</Text> : null}
        {matches.map((match) => (
          <Pressable
            key={match.id}
            role="button"
            aria-pressed={match.id === selected}
            onPress={() => setSelected(match.id)}
            style={styles.match(match.id === selected)}
          >
            <Text variant="strong">{match.name}</Text>
            <Text variant="caption">{`${match.party} · ${t(POSITION_KEY[match.position])}`}</Text>
          </Pressable>
        ))}
      </View>

      {mp ? (
        // A saved position is a new row of the list (the position and date change): the form starts
        // empty again.
        <PositionForm key={`${mp.id}|${mp.position}|${mp.date}`} mp={mp} section={section} />
      ) : null}
    </View>
  );
}

type Section = ReturnType<typeof useReviewAction>;

function PositionForm({ mp, section }: { mp: MpRow; section: Section }) {
  const { t } = useTranslation();
  const { run, fail, enabled } = section;
  const [position, setPosition] = useState<Position | "">("");
  const [date, setDate] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [note, setNote] = useState("");

  const save = async () => {
    if (!enabled || position === "") return;
    const day = date.trim();
    const source = sourceUrl.trim();
    if (day !== "" && !isDay(day)) return fail("date_invalid");
    if (position !== "no_reply" && !isWebAddress(source)) return fail("source_required");
    const answer = await run(
      {
        action: "setMpPosition",
        mpId: mp.id,
        position,
        date: day === "" ? null : day,
        ...(source === "" ? {} : { sourceUrl: source }),
        ...(note.trim() === "" ? {} : { note: note.trim() }),
      },
      { anchor: ANCHOR },
    );
    // Saved: the form is ready for the next entry.
    if (answer) {
      setPosition("");
      setDate("");
      setSourceUrl("");
      setNote("");
    }
  };

  return (
    <View style={styles.card}>
      <Heading level="h3">{mp.name}</Heading>
      <Text variant="caption">
        {t("review.mps.now", { position: t(POSITION_KEY[mp.position]) })}
        {mp.date ? ` · ${mp.date}` : ""}
      </Text>
      <RadioGroup
        label={t("review.mps.position")}
        value={position}
        onChange={setPosition}
        options={POSITIONS.map((value) => ({ value, label: t(POSITION_KEY[value]) }))}
      />
      <View style={styles.fields}>
        <Field
          label={t("review.mps.date")}
          value={date}
          onChange={setDate}
          enabled={enabled}
          inputMode="numeric"
          maxLength={10}
          placeholder="2026-12-03"
          width={200}
        />
        <View style={styles.source}>
          <Field
            label={t("review.mps.sourceUrl")}
            hint={t("review.mps.sourceHelp")}
            value={sourceUrl}
            onChange={setSourceUrl}
            enabled={enabled}
            inputMode="url"
            maxLength={2000}
          />
        </View>
      </View>
      <Field
        label={t("review.mps.note")}
        value={note}
        onChange={setNote}
        enabled={enabled}
        maxLength={1000}
        multiline
      />
      <Enabled enabled={enabled && position !== ""}>
        <Button
          label={t("review.mps.save")}
          size="sm"
          disabled={!enabled || position === ""}
          onPress={() => void save()}
        />
      </Enabled>
    </View>
  );
}

// "The letter was sent to all on …": one entry for every member who has not answered. The server
// leaves out anyone who has, so the list it is given is only a way to say "all of them".
function Letter({ mps, section }: { mps: MpRow[]; section: Section }) {
  const { t } = useTranslation();
  const { run, say, fail, enabled } = section;
  const [date, setDate] = useState("");
  const silent = mps.filter((mp) => mp.position === "no_reply").map((mp) => mp.id);
  const ready = enabled && date.trim() !== "" && silent.length > 0;

  const record = async () => {
    const day = date.trim();
    if (!ready) return;
    if (!isDay(day)) return fail("date_invalid");
    // Nothing on the page changes but the answer under the title: no reload.
    const answer = await run(
      { action: "recordLetter", mpIds: silent, date: day },
      { reload: false },
    );
    if (answer?.recorded !== undefined) {
      say({ text: t("review.mps.letterDone", { count: answer.recorded }), tone: "ok" });
      setDate("");
    }
  };

  return (
    <View style={styles.card}>
      <Heading level="h3">{t("review.mps.letterTitle")}</Heading>
      <Field
        label={t("review.mps.letterSentAll")}
        hint={t("review.mps.letterHelp")}
        value={date}
        onChange={setDate}
        enabled={enabled}
        inputMode="numeric"
        maxLength={10}
        placeholder="2026-12-03"
        width={200}
      />
      <Enabled enabled={ready}>
        <Button
          label={t("review.mps.letterRecord")}
          size="sm"
          variant="secondary"
          disabled={!ready}
          onPress={() => void record()}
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
  card: {
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s4,
  },
  match: (selected: boolean) => ({
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: theme.space.s3,
    paddingVertical: theme.space.s2,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: selected ? theme.colors.primary : theme.colors.line,
    backgroundColor: selected ? theme.colors.soft : theme.colors.card,
    _web: { cursor: "pointer" },
  }),
  fields: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.space.s4,
  },
  source: {
    flexGrow: 1,
    flexBasis: 280,
  },
}));

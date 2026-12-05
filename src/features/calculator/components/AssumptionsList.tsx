import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import SectionHead from "@/components/layout/SectionHead";
import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { sourceById } from "@/features/sources/data/sources";
import { useFormat } from "@/i18n/format";
import { useLocalize } from "@/i18n/localize";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

import { ASSUMPTIONS } from "../data/assumptions";
import { PRESETS } from "../data/presets";
import { splitLead } from "../utils/lead";

// The anchor the footer links to (`/presmetaj#pretpostavki`).
const ANCHOR = "pretpostavki";
const NBSP = "\u00a0";

// Every number the calculator rests on, the page's own section, always open, with each entry's
// sources linked to the registry. The home page's panel links here (`#pretpostavki`) instead of
// listing them.
export default function AssumptionsList() {
  const { t } = useTranslation();

  return (
    <View nativeID={ANCHOR}>
      <SectionHead
        title={t("calculator.assumptionsTitle")}
        lead={t("calculator.assumptionsIntro")}
      />
      <Items />
    </View>
  );
}

function Items() {
  const localize = useLocalize();

  return (
    <View role="list" style={styles.card}>
      {ASSUMPTIONS.map((assumption, index) => {
        const text = localize(assumption.text);
        const { lead, rest } = splitLead(text);

        return (
          <View
            key={assumption.id}
            role="listitem"
            style={[styles.entry, index > 0 && styles.divided]}
          >
            <Text style={styles.text}>
              <Text variant="strong" style={styles.lead}>
                {lead}
              </Text>
              {rest}
            </Text>
            <Sources ids={assumption.sourceIds} />
          </View>
        );
      })}
      <Presets />
    </View>
  );
}

// The three salaries the chips offer, under their own heading as a compact list: the salary in
// bold, its source and the date beside it. A round-number example has none, and its label says
// "example".
function Presets() {
  const { t } = useTranslation();
  const localize = useLocalize();

  return (
    <View role="listitem" style={[styles.entry, styles.divided]}>
      <Heading level="h3">{t("calculator.presetsLabel")}</Heading>
      <View style={styles.presets}>
        {PRESETS.map((preset, index) => (
          <View key={preset.key} style={[styles.preset, index > 0 && styles.presetDivided]}>
            <Text variant="strong" style={styles.presetLabel}>
              {localize(preset.label)}
              {NBSP}
              {t("calculator.salaryUnit")}
            </Text>
            <View style={styles.presetSources}>
              {preset.sourceIds.length > 0 ? <Sources ids={preset.sourceIds} bare /> : null}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// Links to the registry, each with the date the source was checked; an entry with no source is the
// model's own assumption and says so. The title at the caption size in Onest (it is a sentence), the
// date in mono, set off by a rule: evidence under the claim, not part of it. `bare` drops the rule
// (the presets' rows have their own).
function Sources({ ids, bare = false }: { ids: string[]; bare?: boolean }) {
  const { t } = useTranslation();
  const { date } = useFormat();
  const language = useLanguage();
  const localize = useLocalize();

  if (ids.length === 0) return <Chip label={t("calculator.assumptionsNoSource")} />;

  return (
    <View style={bare ? styles.sourcesBare : styles.sources}>
      {ids.map((id) => {
        const source = sourceById(id);
        if (!source) return null;
        return (
          <View key={id} style={styles.source}>
            <Link href={localizedHref(`/izvori#${id}`, language) as Href}>
              <Text variant="caption" style={styles.link}>
                {localize(source.title)}
              </Text>
            </Link>
            <Text variant="mono" style={styles.date}>
              {t("common.checkedOn", { date: date(source.checkedOn) })}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    borderRadius: theme.radius.panel,
    overflow: "hidden",
  },
  // Between two entries the gap is the padding of both (40 to 64), far more than the 12 inside one.
  entry: {
    gap: theme.space.s3,
    padding: theme.layout.panelPad,
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  text: {
    maxWidth: theme.layout.measure,
    color: theme.colors.body,
  },
  lead: {
    color: theme.colors.ink,
  },
  presets: {
    marginTop: theme.space.s1,
  },
  preset: {
    flexDirection: { xs: "column", md: "row" },
    alignItems: { xs: "stretch", md: "flex-start" },
    gap: { xs: theme.space.s2, md: theme.space.s5 },
    paddingVertical: theme.space.s3,
  },
  presetDivided: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.soft,
  },
  presetLabel: {
    color: theme.colors.ink,
    width: { xs: "auto", md: 200 },
  },
  presetSources: {
    flexShrink: 1,
    flexGrow: 1,
    minWidth: 0,
  },
  sources: {
    maxWidth: theme.layout.measure,
    gap: theme.space.s2,
    paddingLeft: theme.space.s3,
    borderLeftWidth: 2,
    borderLeftColor: theme.colors.line,
  },
  sourcesBare: {
    gap: theme.space.s2,
  },
  source: {
    gap: theme.space.s1,
  },
  link: {
    color: theme.colors.primary,
    _web: { textDecorationLine: "underline", cursor: "pointer" },
  },
  date: {
    color: theme.colors.muted,
  },
}));

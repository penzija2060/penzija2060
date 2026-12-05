import { Link, type Href } from "expo-router";
import { createElement } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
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

// Every number the calculator rests on. By default a closed <details> under the result; `full` is
// the page's own section, always open, with each entry's sources linked to the registry.
export default function AssumptionsList({ full = false }: { full?: boolean }) {
  const { t } = useTranslation();

  if (full) {
    return (
      <View nativeID={ANCHOR}>
        <SectionHead
          title={t("calculator.assumptionsTitle")}
          lead={t("calculator.assumptionsIntro")}
        />
        <Items full />
      </View>
    );
  }

  // <details> is the browser's own disclosure: it works before the page's script has loaded, and
  // is not a React Native component, so the View around it carries the text styles it inherits.
  return Platform.OS === "web" ? (
    <View style={styles.details}>
      {createElement(
        "details",
        null,
        createElement("summary", null, t("calculator.assumptionsTitle")),
        <Items full={false} />,
      )}
    </View>
  ) : (
    <Items full={false} />
  );
}

function Items({ full }: { full: boolean }) {
  const localize = useLocalize();

  return (
    <View role="list" style={full ? styles.card : styles.list}>
      {ASSUMPTIONS.map((assumption, index) => {
        const text = localize(assumption.text);
        const { lead, rest } = splitLead(text);

        return (
          <View
            key={assumption.id}
            role="listitem"
            style={full ? [styles.entry, index > 0 && styles.divided] : undefined}
          >
            {full ? (
              <Text style={styles.text}>
                <Text variant="strong" style={styles.lead}>
                  {lead}
                </Text>
                {rest}
              </Text>
            ) : (
              <Text style={styles.itemText}>{text}</Text>
            )}
            {full ? <Sources ids={assumption.sourceIds} /> : null}
          </View>
        );
      })}
      {full ? <Presets /> : null}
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
// model's own assumption and says so. Set small and in mono, muted, set off by a rule: evidence
// under the claim, not part of it. `bare` drops the rule (the presets' rows have their own).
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
              <Text variant="mono" style={styles.link}>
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
  details: {
    _web: {
      color: theme.colors.primary,
      cursor: "pointer",
      fontFamily: theme.fonts.body,
      fontSize: theme.typography.caption.fontSize,
      fontWeight: 600,
      lineHeight: "32px",
    },
  },
  list: {
    marginTop: theme.space.s2,
    gap: theme.space.s2,
    paddingLeft: theme.space.s4,
    _web: { cursor: "auto" },
  },
  itemText: {
    ...theme.typography.caption,
    color: theme.colors.muted,
  },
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
    ...theme.typography.micro,
    color: theme.colors.primary,
    textDecorationLine: "underline",
    textDecorationColor: theme.colors.faint,
  },
  date: {
    ...theme.typography.micro,
    color: theme.colors.muted,
  },
}));

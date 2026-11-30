import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Chip from "@/components/ui/Chip";
import Text from "@/components/ui/Text";
import { displayHost, isWebAddress } from "@/features/allies/utils/host";
import { useFormat } from "@/i18n/format";
import type { Tone } from "@/theme/theme";

import type { MpRow, Position } from "../types";

// React Native Web renders `href` as an anchor and reads `hrefAttrs` for its target and rel (see
// ExternalButton). A source is somebody else's page: it opens in a new tab.
const NEW_TAB: object = { hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } };

// One tone per position, and a word in every chip: against is oxblood, partly is copper, for is
// teal, and no reply is neutral (silence is not a verdict).
const TONE: Record<Position, Tone> = {
  for: "good",
  against: "bad",
  partial: "mid",
  no_reply: "neutral",
};
const LABEL = {
  for: "mps.position.for",
  against: "mps.position.against",
  partial: "mps.position.partial",
  no_reply: "mps.position.noReply",
} as const;

// The members as a table: name, group, constituency, position, and the date and source of the
// position. Div-based rows with table roles, because the cells hold components. The constituency
// and the date and source go at 721 px and wider; below that the date and source of an answer sit
// under its chip, so a phone never shows an answer without where it was given.
export default function MpTable({ rows }: { rows: MpRow[] }) {
  const { t } = useTranslation();

  return (
    <View role="table" aria-label={t("mps.title")} style={styles.table}>
      <View role="rowgroup">
        <View role="row" style={[styles.row, styles.head]}>
          <Text role="columnheader" variant="small" style={[styles.th, styles.name]}>
            {t("mps.columns.name")}
          </Text>
          <Text role="columnheader" variant="small" style={[styles.th, styles.party]}>
            {t("mps.columns.party")}
          </Text>
          <Text role="columnheader" variant="small" style={[styles.th, styles.constituency]}>
            {t("mps.columns.constituency")}
          </Text>
          <Text role="columnheader" variant="small" style={[styles.th, styles.position]}>
            {t("mps.columns.position")}
          </Text>
          <Text role="columnheader" variant="small" style={[styles.th, styles.source]}>
            {t("mps.columns.dateSource")}
          </Text>
        </View>
      </View>
      <View role="rowgroup">
        {rows.map((row, index) => (
          <Line key={row.id} row={row} last={index === rows.length - 1} />
        ))}
      </View>
    </View>
  );
}

function Line({ row, last }: { row: MpRow; last: boolean }) {
  const { t } = useTranslation();

  return (
    <View role="row" style={[styles.row, !last && styles.divided]}>
      <View role="cell" style={styles.name}>
        <Text variant="strong">{row.name}</Text>
      </View>
      <View role="cell" style={styles.party}>
        <Text>{row.party}</Text>
      </View>
      <View role="cell" style={styles.constituency}>
        <Text>{row.constituency}</Text>
      </View>
      <View role="cell" style={styles.position}>
        <Chip tone={TONE[row.position]} label={t(LABEL[row.position])} />
        {row.position !== "no_reply" ? (
          <View style={styles.underChip}>
            <Evidence row={row} />
          </View>
        ) : null}
      </View>
      <View role="cell" style={styles.source}>
        <Evidence row={row} letter />
      </View>
    </View>
  );
}

// The date and the source of the position, in mono: "12.12.2026 · parlament.example". An answer
// links its source; "no reply" says when the letter went out, or that it has not yet (the phone
// layout leaves the line out for those: `letter` is only set in the wide column).
function Evidence({ row, letter = false }: { row: MpRow; letter?: boolean }) {
  const { t } = useTranslation();
  const { date } = useFormat();

  if (row.position === "no_reply") {
    if (!letter) return null;
    return row.letterSentAt ? (
      <Text variant="mono">{t("mps.letterSource", { date: date(row.letterSentAt) })}</Text>
    ) : (
      <Text variant="small">{t("mps.noLetterYet")}</Text>
    );
  }

  return (
    <View style={styles.evidence}>
      {row.date ? (
        <Text variant="mono">{row.sourceUrl ? `${date(row.date)} ·` : date(row.date)}</Text>
      ) : null}
      {row.sourceUrl ? <Source url={row.sourceUrl} /> : null}
    </View>
  );
}

// The source as the host it is on, linked when it is a web address (the page never follows any
// other scheme, whatever the table holds).
function Source({ url }: { url: string }) {
  const { t } = useTranslation();
  const host = displayHost(url);

  if (!isWebAddress(url)) return <Text variant="mono">{host}</Text>;
  return (
    <Link href={url as Href} asChild>
      <Pressable
        role="link"
        aria-label={`${host}, ${t("common.external")}`}
        {...NEW_TAB}
        style={styles.sourceLink}
      >
        <Text variant="mono" style={styles.link}>
          {host}
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create((theme) => ({
  table: {
    ...theme.surfaces.card,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: theme.space.s3,
    paddingVertical: theme.space.s3,
    paddingHorizontal: { xs: theme.space.s3, md: theme.space.s4 },
  },
  head: {
    paddingVertical: theme.space.s3,
    backgroundColor: theme.colors.tableHead,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  divided: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.soft,
  },
  th: {
    fontWeight: "700",
  },
  // The column widths: the same on the header and on every line. Cells never grow past their
  // share, so a long name wraps instead of pushing the chip out.
  name: {
    flexGrow: 5,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  party: {
    flexGrow: 4,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  constituency: {
    display: { xs: "none", md: "flex" },
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  position: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: { xs: 112, md: 120 },
    gap: theme.space.s1,
  },
  source: {
    display: { xs: "none", md: "flex" },
    flexGrow: 5,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  underChip: {
    display: { xs: "flex", md: "none" },
  },
  evidence: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: theme.space.s2,
  },
  // A source's host can be long: it breaks rather than leaving the cell.
  sourceLink: {
    maxWidth: "100%",
  },
  link: {
    color: theme.colors.primary,
    _web: { textDecorationLine: "underline", cursor: "pointer", overflowWrap: "anywhere" },
  },
}));

import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Chip from "@/components/ui/Chip";
import Text from "@/components/ui/Text";
import { displayHost, isWebAddress } from "@/lib/webAddress";
import { useFormat } from "@/i18n/format";
import { compareText } from "@/lib/compareText";
import { MP_LETTER } from "../data/letter";
import { mailtoHref } from "../utils/mailto";
import { useLocalize } from "@/i18n/localize";
import type { Tone } from "@/theme/theme";

import type { MpRow, Position } from "../types";

// React Native Web renders `href` as an anchor and reads `hrefAttrs` for its target and rel (see
// ExternalButton). A source is somebody else's page: it opens in a new tab.
const NEW_TAB: object = { hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } };

// React Native Web renders `Text` with `role="strong"` as <strong> and with `href` as <a>; the
// React Native types know neither, so they are spread as plain objects (as NEW_TAB is).
const STRONG: object = { role: "strong" };
const hrefProps = (href: string): object => ({ href });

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

// The rows under their parties, alphabetical (`compareText`, the same on the server and in the
// browser), each party once with its members in the order they came.
function groupByParty(rows: MpRow[]): { party: string; rows: MpRow[] }[] {
  const groups = new Map<string, MpRow[]>();
  for (const row of rows) groups.set(row.party, [...(groups.get(row.party) ?? []), row]);
  return [...groups.keys()]
    .sort(compareText)
    .map((party) => ({ party, rows: groups.get(party) ?? [] }));
}

// The members as a table grouped by parliamentary group: a heading row per group (the party and
// how many members it has), then a row per member with the name, the constituency, the position
// and the date and source of the position. Div-based rows with table roles, because the cells hold
// components. The constituency and the date and source have columns of their own at 721 px and
// wider; below that the constituency sits under the name and the date and source of an answer
// under its chip, so a phone never shows an answer without where it was given. A member the letter
// has not reached yet has an empty source cell: the page says so once, above the table.
export default function MpTable({ rows }: { rows: MpRow[] }) {
  const { t } = useTranslation();

  return (
    <View role="table" aria-label={t("mps.title")} style={styles.table}>
      <View role="rowgroup">
        <View role="row" style={[styles.row, styles.head]}>
          <Text role="columnheader" variant="label" style={[styles.th, styles.name]}>
            {t("mps.columns.name")}
          </Text>
          <Text role="columnheader" variant="label" style={[styles.th, styles.constituency]}>
            {t("mps.columns.constituency")}
          </Text>
          <Text role="columnheader" variant="label" style={[styles.th, styles.position]}>
            {t("mps.columns.position")}
          </Text>
          <Text role="columnheader" variant="label" style={[styles.th, styles.source]}>
            {t("mps.columns.dateSource")}
          </Text>
        </View>
      </View>
      {groupByParty(rows).map((group) => (
        <View key={group.party} role="rowgroup">
          <View role="row" style={[styles.row, styles.group]}>
            <Text role="rowheader" variant="label" style={styles.party}>
              {group.party}
            </Text>
            <Text variant="caption">{t("mps.groupCount", { count: group.rows.length })}</Text>
          </View>
          {group.rows.map((row) => (
            <Line key={row.id} row={row} />
          ))}
        </View>
      ))}
    </View>
  );
}

function Line({ row }: { row: MpRow }) {
  const { t } = useTranslation();
  const subject = useLocalize()(MP_LETTER.subject);

  return (
    <View role="row" style={[styles.row, styles.divided]}>
      <View role="cell" style={styles.name}>
        {/* One block of text, so a fetcher reads the name and the address on one line. The name is
            a <strong> (role "strong"): the first text of the row. The address is the member's
            official one; the link opens the visitor's own mail program (never a TextLink: its
            href would pass through localizedHref and expo-router's Link). */}
        <Text style={styles.contact}>
          <Text {...STRONG} style={styles.member}>
            {row.name}
          </Text>
          {" · "}
          {row.email ? <Text variant="mono">{row.email}</Text> : t("mps.noEmail")}
          {row.email ? (
            <>
              {" · "}
              <Text
                role="link"
                {...hrefProps(mailtoHref(row.email, subject))}
                aria-label={t("mps.writeTo", { name: row.name })}
                style={styles.link}
              >
                {t("mps.write")}
              </Text>
            </>
          ) : null}
        </Text>
        <Text variant="caption" style={styles.underName}>
          {row.constituency}
        </Text>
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

// The date and the source of the position, in mono: "12.12.2026, parlament.example". An answer
// links its source; "no reply" says when the letter went out, if it has (the phone layout leaves
// the line out for those: `letter` is only set in the wide column).
function Evidence({ row, letter = false }: { row: MpRow; letter?: boolean }) {
  const { t } = useTranslation();
  const { date } = useFormat();

  if (row.position === "no_reply") {
    if (!letter || !row.letterSentAt) return null;
    return <Text variant="mono">{t("mps.letterSource", { date: date(row.letterSentAt) })}</Text>;
  }

  return (
    <View style={styles.evidence}>
      {row.date ? (
        <Text variant="mono">{row.sourceUrl ? `${date(row.date)},` : date(row.date)}</Text>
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
    backgroundColor: theme.colors.tableHead,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  // A group's heading row: the party in ink and the count beside it, on the table head's ground.
  group: {
    flexWrap: "wrap",
    alignItems: "baseline",
    backgroundColor: theme.colors.tableHead,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  divided: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.soft,
  },
  th: {
    color: theme.colors.muted,
  },
  party: {
    color: theme.colors.ink,
  },
  // The column widths: the same on the header and on every line. Cells never grow past their
  // share, so a long name wraps at a space instead of pushing the chip out; a word is never broken
  // (the party, which did break on phones, has its own row now).
  name: {
    flexGrow: 5,
    flexShrink: 1,
    flexBasis: 0,
    gap: 2,
  },
  contact: {
    _web: { overflowWrap: "anywhere" },
  },
  member: {
    fontWeight: "600",
    _web: { overflowWrap: "normal" },
  },
  // The constituency under the name on a phone, in its own column from `md`.
  underName: {
    display: { xs: "flex", md: "none" },
  },
  constituency: {
    display: { xs: "none", md: "flex" },
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 0,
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

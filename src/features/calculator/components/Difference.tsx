import { useTranslation } from "react-i18next";
import { View, type TextProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Reserve from "@/components/ui/Reserve";
import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";

import { TODAY_ENTRY_FEE } from "../assumptions";
import { WIDEST_COMPARISON } from "../model";

const NBSP = " ";

type Amounts = {
  // Both are amounts in MKD: the monthly difference, and the savings lost to the entry fee alone.
  difference: number;
  entryFeeCost: number;
};

type Props = Amounts & {
  // What the server's HTML showed (a shared link's numbers, or the defaults). When the visitor's
  // own numbers have no difference to show (no salary), the box stays where it was, hidden, with
  // these amounts in it, so nothing below it moves.
  served: Amounts;
  // The lines are hidden for now, keeping their room (see `useConcealed`).
  concealed?: boolean;
};

type TextStyle = TextProps["style"];

// A sentence with one amount in it, the amount set apart. The translation puts the amount where
// the language wants it; the split finds it again.
function WithAmount({
  sentence,
  amount,
  style,
  amountStyle,
}: {
  sentence: string;
  amount: string;
  style: TextStyle;
  amountStyle: TextStyle;
}) {
  const at = sentence.indexOf(amount);
  if (at === -1) return <Text style={style}>{sentence}</Text>;
  return (
    <Text style={style}>
      {sentence.slice(0, at)}
      <Text style={amountStyle}>{amount}</Text>
      {sentence.slice(at + amount.length)}
    </Text>
  );
}

// The two lines of the box: the difference, and the entry fee alone under it.
function Lines({ difference, entryFeeCost }: Amounts) {
  const { t } = useTranslation();
  const { denars, percent } = useFormat();
  const month = `+${denars(difference)}`;
  const lost = `≈${NBSP}${denars(entryFeeCost)}`;

  return (
    <View style={styles.lines}>
      <WithAmount
        sentence={t("calculator.difference", { amount: month })}
        amount={month}
        style={styles.sentence}
        amountStyle={styles.amount}
      />
      {entryFeeCost > 0 ? (
        <WithAmount
          sentence={t("calculator.entryFeeLine", {
            fee: percent(TODAY_ENTRY_FEE, 1),
            amount: lost,
          })}
          amount={lost}
          style={styles.sub}
          amountStyle={styles.subAmount}
        />
      ) : null}
    </View>
  );
}

// What the difference is worth, on the "good" tone, with the entry fee alone under it, and the
// reminder under both that the figures are an illustration. The lines take the room of the
// longest figures they can show, so the visitor's own numbers change the text and nothing else.
export default function Difference({ difference, entryFeeCost, served, concealed = false }: Props) {
  const { t } = useTranslation();
  const live = difference > 0;
  const shown = live ? { difference, entryFeeCost } : served;

  return (
    <View style={styles.difference}>
      {shown.difference > 0 ? (
        <View style={styles.box(live)} aria-hidden={!live}>
          <Reserve
            concealed={concealed}
            candidates={[
              <Lines key="served" {...served} />,
              <Lines key="widest" {...WIDEST_COMPARISON} />,
            ]}
          >
            <Lines {...shown} />
          </Reserve>
        </View>
      ) : null}
      <Text variant="small">{t("calculator.illustrative")}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  difference: {
    gap: theme.space.s2,
  },
  lines: {
    gap: theme.space.s2,
  },
  box: (live: boolean) => ({
    paddingVertical: theme.space.s4,
    paddingHorizontal: theme.space.s4,
    borderRadius: theme.radius.md,
    backgroundColor: theme.tones.good.surface,
    _web: live ? {} : { visibility: "hidden" },
  }),
  sentence: {
    color: theme.tones.good.ink,
  },
  amount: {
    ...theme.typography.h3,
    fontWeight: "800",
    color: theme.tones.good.ink,
  },
  sub: {
    ...theme.typography.caption,
    color: theme.colors.body,
  },
  subAmount: {
    fontWeight: "700",
    color: theme.colors.ink,
  },
}));

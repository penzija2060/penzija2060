import { Link, type Href } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Reserve from "@/components/ui/Reserve";
import Text from "@/components/ui/Text";
import {
  compare,
  WIDEST_COMPARISON,
  WIDEST_INPUTS,
  type Inputs,
} from "@/features/calculator/model";
import { useCalculatorStore } from "@/features/calculator/store";
import { resolveInputs, shareHref } from "@/features/calculator/utils/params";
import { useConcealed } from "@/hooks/useConcealed";
import { NBSP, useFormat } from "@/i18n/format";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

import type { Step } from "../data/types";
import { personalCost } from "../utils/cost";

type Props = {
  step: Step;
  // What the server rendered: a shared link's inputs, or null for the defaults.
  initial: Inputs | null;
  fromUrl: boolean;
};

// The amount, at the stat size, and the line that says which numbers it was calculated for.
function Amount({ cost }: { cost: number }) {
  const { denars } = useFormat();
  return <Text style={styles.amount}>{`≈${NBSP}${denars(cost)}`}</Text>;
}

function CalculatedFor({ inputs }: { inputs: Inputs }) {
  const { t } = useTranslation();
  const { denars, years } = useFormat();
  return (
    <Text variant="small">
      {t("recipe.costInputs", { age: years(inputs.age), salary: denars(inputs.salary) })}
    </Text>
  );
}

// What this step costs the visitor, from the calculator's open model with everything else held
// constant. A shared link's inputs win and are only shown (spec 13.8); otherwise the visitor's own
// numbers from the calculator, loaded once the page's script runs, otherwise the defaults. The
// card says which numbers it used. Nothing is shown for a step the model has no cost for.
export default function PersonalCost({ step, initial, fromUrl }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();
  const storedInputs = useCalculatorStore((state) => state.inputs);
  // False for the server HTML and the first client render, which must be the same.
  const [resolved, setResolved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await useCalculatorStore.persist.rehydrate();
      } catch {
        // Blocked or full storage: the page still works, with the defaults.
      } finally {
        if (!cancelled) setResolved(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const inputs = useMemo(
    () =>
      resolveInputs({
        url: fromUrl ? initial : null,
        stored: resolved ? storedInputs : null,
      }),
    [fromUrl, initial, resolved, storedInputs],
  );
  const comparison = useMemo(() => compare(inputs), [inputs]);
  // What the server's HTML showed: the shared link's numbers, or the defaults. If the visitor's own
  // numbers cost nothing here (no salary), the card stays where it was, hidden, with these in it,
  // so nothing below it moves.
  const served = useMemo(
    () => resolveInputs({ url: fromUrl ? initial : null, stored: null }),
    [fromUrl, initial],
  );
  const servedComparison = useMemo(() => compare(served), [served]);
  // The visitor's own numbers are on show in place of the server's: the texts that hold them are
  // hidden (keeping their room) while it happens.
  const concealed = useConcealed(inputs.age !== served.age || inputs.salary !== served.salary);
  const cost = personalCost(step, comparison);
  const live = cost !== null && cost > 0;
  const servedCost = personalCost(step, servedComparison);
  const shown = live ? { cost, inputs } : { cost: servedCost, inputs: served };
  if (step.cost === undefined || shown.cost === null || shown.cost <= 0) return null;

  // The amounts the card has to be able to hold: the server's, and the longest there can be.
  const amountCandidates = [servedCost, personalCost(step, WIDEST_COMPARISON)].flatMap((amount) =>
    amount !== null && amount > 0 ? [<Amount key={amount} cost={amount} />] : [],
  );

  // A shared link's numbers stay in the link to the calculator, so what is on screen is what opens.
  const calculator = fromUrl
    ? shareHref(shown.inputs, language)
    : localizedHref("/presmetaj", language);

  return (
    <View style={styles.card(live)} aria-hidden={!live}>
      <Text variant="caption">{t("recipe.costTitle")}</Text>
      <Reserve concealed={concealed} candidates={amountCandidates}>
        <Amount cost={shown.cost} />
      </Reserve>
      <Text variant="caption">{t(`recipe.cost.${step.cost}`)}</Text>
      <Reserve
        concealed={concealed}
        candidates={[
          <CalculatedFor key="served" inputs={served} />,
          <CalculatedFor key="widest" inputs={WIDEST_INPUTS} />,
        ]}
      >
        <CalculatedFor inputs={shown.inputs} />
      </Reserve>
      <Text variant="small">{t("recipe.costNote")}</Text>
      <Link href={calculator as Href}>
        <View style={styles.linkBox}>
          <Text variant="label" style={styles.link}>
            {t("recipe.costChange")}
          </Text>
        </View>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: (live: boolean) => ({
    ...theme.surfaces.card,
    padding: theme.layout.pad,
    gap: theme.space.s2,
    _web: live ? {} : { visibility: "hidden" },
  }),
  amount: {
    ...theme.typography.stat,
    fontWeight: "800",
    color: theme.colors.ink,
  },
  linkBox: {
    minHeight: 32,
    justifyContent: "center",
  },
  link: {
    color: theme.colors.primary,
    textDecorationLine: "underline",
    textDecorationColor: theme.colors.faint,
  },
}));

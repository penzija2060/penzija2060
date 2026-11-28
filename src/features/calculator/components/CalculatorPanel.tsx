import { useEffect, useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { compare, type Inputs } from "../model";
import { useCalculatorStore } from "../store";
import { resolveInputs } from "../utils/params";
import AssumptionsList from "./AssumptionsList";
import CalculatorInputs from "./CalculatorInputs";
import Difference from "./Difference";
import ResultBars from "./ResultBars";

type Props = {
  // What the server rendered: the shared link's inputs, or the defaults.
  initial: Inputs;
  // Whether `initial` came from the address.
  fromUrl: boolean;
  // The home page's panel: one column at every width, with the assumptions folded under the result.
  compact?: boolean;
  // Sits under the calculator, set off by a rule (the join form on the home page).
  children?: ReactNode;
};

// The calculator: inputs, the two pensions, the difference. It renders `initial` until the page's
// script has loaded the visitor's stored inputs; a shared link then keeps its own inputs (spec 13.8)
// and anything else takes the stored ones.
export default function CalculatorPanel({ initial, fromUrl, compact = false, children }: Props) {
  const storedInputs = useCalculatorStore((state) => state.inputs);
  const setInputs = useCalculatorStore((state) => state.set);
  // False for the server HTML and the first client render, so both are the same HTML.
  const [resolved, setResolved] = useState(false);
  const inputs = resolved && storedInputs ? storedInputs : initial;
  // The effect depends on the two numbers, not on the object the loader hands over.
  const { age: initialAge, salary: initialSalary } = initial;

  useEffect(() => {
    let cancelled = false;
    // `resolved` keeps the stored inputs out of sight until a shared link has had its say.
    void Promise.resolve(useCalculatorStore.persist.rehydrate()).then(() => {
      if (cancelled) return;
      const url = fromUrl ? { age: initialAge, salary: initialSalary } : null;
      const stored = useCalculatorStore.getState().inputs;
      // With neither, the store stays empty: the defaults are not the visitor's numbers, and step
      // pages show a personal cost only for numbers the visitor has chosen.
      if (url || stored) setInputs(resolveInputs({ url, stored }));
      setResolved(true);
    });
    return () => {
      cancelled = true;
    };
  }, [fromUrl, initialAge, initialSalary, setInputs]);

  const comparison = useMemo(() => compare(inputs), [inputs]);

  return (
    <View style={styles.panel}>
      <View style={styles.body(compact)}>
        <View style={styles.column(compact)}>
          <CalculatorInputs inputs={inputs} onChange={setInputs} />
        </View>
        <View style={styles.column(compact)}>
          <ResultBars today={comparison.today} blueprint={comparison.blueprint} />
          <Difference difference={comparison.difference} entryFeeCost={comparison.entryFeeCost} />
          {compact ? <AssumptionsList /> : null}
        </View>
      </View>
      {children ? <View style={styles.extra}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  panel: {
    ...theme.surfaces.card,
    borderRadius: theme.radius.panel,
    padding: theme.layout.panelPad,
    gap: theme.space.s5,
    _web: { boxShadow: "0 1px 2px rgba(31,35,40,0.05), 0 16px 40px rgba(31,35,40,0.10)" },
  },
  // One column on phones and tablets and in the compact panel; two from `lg` otherwise.
  body: (compact: boolean) => ({
    flexDirection: compact ? { xs: "column" } : { xs: "column", lg: "row" },
    gap: compact ? { xs: theme.space.s5 } : { xs: theme.space.s5, lg: theme.space.s7 },
  }),
  // Equal columns when side by side. The basis stays `auto` while they stack: a zero basis in a
  // column collapses them.
  column: (compact: boolean) => ({
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: compact ? { xs: "auto" } : { xs: "auto", lg: 0 },
    minWidth: 0,
    gap: theme.space.s4,
  }),
  extra: {
    paddingTop: theme.space.s5,
    borderTopWidth: 1,
    borderTopColor: theme.colors.soft,
  },
}));

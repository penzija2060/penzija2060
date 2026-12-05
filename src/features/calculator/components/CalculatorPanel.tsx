import { useEffect, useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";

import TextLink from "@/components/ui/TextLink";

import { useConcealed } from "@/hooks/useConcealed";

import { compare, type Inputs } from "../model";
import { useCalculatorStore } from "../store";
import { createAddressWriter } from "../utils/address";
import { resolveInputs } from "../utils/params";
import CalculatorInputs from "./CalculatorInputs";
import Difference from "./Difference";
import ResultBars from "./ResultBars";
import ShareRow from "./ShareRow";

type Props = {
  // What the server rendered: the shared link's inputs, or the defaults.
  initial: Inputs;
  // Whether `initial` came from the address. When it did not, `initial` is the defaults.
  fromUrl: boolean;
  // The home page's panel: a footnote link to the assumptions after the children (the join form), not the list.
  compact?: boolean;
  // The calculator's own page: the address follows the inputs (so the language toggle and a copied
  // link carry them) and a link to the calculation is offered under the panel.
  standalone?: boolean;
  // Sits under the calculator, set off by a rule (the join form on the home page).
  children?: ReactNode;
};

// The calculator: inputs, the two pensions, the difference. A shared link's inputs are only shown
// (spec 13.8): they replace nothing the visitor stored, and the store is written only when the
// visitor changes a number. Until the page's script has loaded the stored inputs, it renders
// `initial`, so the server HTML and the first client render are the same.
export default function CalculatorPanel({
  initial,
  fromUrl,
  compact = false,
  standalone = false,
  children,
}: Props) {
  const { t } = useTranslation();
  const storedInputs = useCalculatorStore((state) => state.inputs);
  const setInputs = useCalculatorStore((state) => state.set);
  // False for the server HTML and the first client render.
  const [resolved, setResolved] = useState(false);
  // True from the visitor's first change: from then on the numbers on show are their own.
  const [edited, setEdited] = useState(false);

  const inputs = useMemo(
    () =>
      resolveInputs({
        url: fromUrl && !edited ? initial : null,
        stored: edited || resolved ? storedInputs : null,
      }),
    [edited, fromUrl, initial, resolved, storedInputs],
  );
  const comparison = useMemo(() => compare(inputs), [inputs]);
  // What the server rendered, which `Difference` keeps room for when the visitor's own numbers have
  // nothing to show there.
  const servedInputs = useMemo(
    () => resolveInputs({ url: fromUrl ? initial : null, stored: null }),
    [fromUrl, initial],
  );
  const served = useMemo(() => compare(servedInputs), [servedInputs]);
  // The visitor's own numbers are on show in place of the server's: they change the text of the
  // places that hold numbers, which are hidden (keeping their room) while it happens.
  const concealed = useConcealed(
    !edited && (inputs.age !== servedInputs.age || inputs.salary !== servedInputs.salary),
  );
  // On the calculator's own page the address follows the inputs, a moment after they settle.
  const [address] = useState(createAddressWriter);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await useCalculatorStore.persist.rehydrate();
      } catch {
        // Blocked or full storage: the calculator still works, without the stored inputs.
      } finally {
        if (!cancelled) setResolved(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // A pending address update is written when the panel goes away (the writer drops it if the page
  // has already moved on).
  useEffect(() => address.flush, [address]);

  const change = (next: Inputs) => {
    setEdited(true);
    setInputs(next);
    if (standalone) address.write(next);
  };

  return (
    <View style={styles.root}>
      <View style={styles.panel}>
        <View style={styles.body}>
          <View style={styles.column}>
            <CalculatorInputs
              inputs={inputs}
              served={servedInputs}
              concealed={concealed}
              onChange={change}
            />
          </View>
          <View style={styles.column}>
            <ResultBars
              today={comparison.today}
              blueprint={comparison.blueprint}
              served={served}
              concealed={concealed}
              flowing={edited}
            />
            <Difference
              difference={comparison.difference}
              entryFeeCost={comparison.entryFeeCost}
              served={served}
              concealed={concealed}
            />
          </View>
        </View>
        {children ? <View style={styles.extra}>{children}</View> : null}
        {compact ? (
          <View style={styles.footnote}>
            <TextLink href="/presmetaj#pretpostavki" label={t("calculator.allAssumptions")} quiet />
          </View>
        ) : null}
      </View>
      {standalone ? <ShareRow inputs={inputs} sharedLink={fromUrl && !edited} /> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: {
    gap: theme.space.s5,
  },
  panel: {
    ...theme.surfaces.card,
    borderRadius: theme.radius.panel,
    padding: theme.layout.panelPad,
    gap: theme.space.s5,
    _web: { boxShadow: "0 1px 2px rgba(31,35,40,0.05), 0 16px 40px rgba(31,35,40,0.10)" },
  },
  // One column on phones and tablets; two from `lg`.
  body: {
    flexDirection: { xs: "column", lg: "row" },
    gap: { xs: theme.space.s5, lg: theme.space.s7 },
  },
  // Equal columns when side by side. The basis stays `auto` while they stack: a zero basis in a
  // column collapses them.
  column: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
    gap: theme.space.s4,
  },
  // The panel's last line, after the join form; a smaller gap above it than between the blocks.
  footnote: {
    marginTop: -theme.space.s2,
  },
  extra: {
    paddingTop: theme.space.s5,
    borderTopWidth: 1,
    borderTopColor: theme.colors.soft,
  },
}));

import { Children, type ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import type { Responsive } from "@/theme/theme";

type Props = {
  columns: Responsive;
  fillLastRow?: boolean;
  children: ReactNode;
};

const mapValues = <T, R>(record: Partial<Record<keyof Responsive, T>>, map: (value: T) => R) =>
  Object.fromEntries(
    Object.entries(record).flatMap(([key, value]) =>
      value === undefined ? [] : [[key, map(value as T)]],
    ),
  ) as Partial<Record<keyof Responsive, R>>;

export default function Grid({ columns, fillLastRow = false, children }: Props) {
  return (
    <View style={styles.grid}>
      {Children.map(children, (child) => (
        <View style={styles.cell(columns, fillLastRow)}>{child}</View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    // Between cards: 16 in both directions (spec section 6).
    rowGap: theme.space.s4,
    marginHorizontal: -theme.space.s2,
  },
  cell: (columns: Responsive, fillLastRow: boolean) => ({
    width: mapValues(columns, (count) => `${100 / count}%` as const),
    flexGrow: fillLastRow ? 1 : 0,
    paddingHorizontal: theme.space.s2,
  }),
}));

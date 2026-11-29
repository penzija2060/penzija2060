import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

type Props = {
  // The texts the place may have to hold, each laid out as the live one is (the number a visitor's
  // own inputs would produce, at its longest).
  candidates: ReactNode[];
  // What is on show.
  children: ReactNode;
  // Hide what is on show for now, keeping its room (see `useConcealed`).
  concealed?: boolean;
};

// A place whose text depends on numbers that change after the page's script has run (the
// calculator's stored inputs replacing the server's defaults) must not change its height, or it
// moves everything below it. Every candidate is laid out, hidden, in the same grid cell as the
// text on show, so the cell is as tall as the tallest of them at whatever width the page has. Web
// only (the grid is `_web`), like the rest of the site.
export default function Reserve({ candidates, children, concealed = false }: Props) {
  return (
    <View style={styles.stack}>
      {candidates.map((candidate, index) => (
        <View key={index} aria-hidden style={styles.candidate}>
          {candidate}
        </View>
      ))}
      <View style={styles.shown(concealed)}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    _web: { display: "grid" },
  },
  candidate: {
    _web: { gridArea: "1 / 1", visibility: "hidden", pointerEvents: "none" },
  },
  shown: (concealed: boolean) => ({
    _web: concealed ? { gridArea: "1 / 1", visibility: "hidden" } : { gridArea: "1 / 1" },
  }),
});

import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Heading from "@/components/ui/Heading";

type Props = {
  title: string;
  // The anchor a link can name (`/za-nas#dnevnik`, `/za-nas#greska`): the id of the card's outer view.
  anchor?: string;
  // `large` is the title the mock gives the main cards, `small` the one for the cards beside them.
  size?: "large" | "small";
  // The slate card, used only for the founding group (dark is used nowhere else on this page).
  dark?: boolean;
  children: ReactNode;
};

// A white card with a title: the building block of the About and Privacy pages. Every title is an
// h2, whatever its size, so the headings stay in order under the page's h1. The content is capped
// at the reading measure; the card keeps its width, so the columns stay aligned.
export default function InfoCard({ title, anchor, size = "large", dark = false, children }: Props) {
  return (
    <View nativeID={anchor} style={styles.card(dark)}>
      <Heading
        level={size === "large" ? "h2" : "h3"}
        aria-level={2}
        style={dark ? styles.onDark : undefined}
      >
        {title}
      </Heading>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: (dark: boolean) => ({
    ...theme.surfaces.card,
    padding: theme.layout.panelPad,
    gap: theme.space.s3,
    // The slate card: fill and border in the one colour, as in the mock.
    backgroundColor: dark ? theme.colors.primary : theme.colors.card,
    borderColor: dark ? theme.colors.primary : theme.colors.line,
  }),
  content: {
    maxWidth: theme.layout.measure,
    gap: theme.space.s3,
  },
  onDark: {
    color: theme.colors.onPrimary,
  },
}));

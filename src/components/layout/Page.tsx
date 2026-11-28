import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

// Header, a centred content column and the footer, scrolling as one page.
export default function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
      <SiteHeader />
      <View style={styles.content}>{children}</View>
      <SiteFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme, runtime) => ({
  scroll: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    minHeight: "100%",
    paddingTop: runtime.insets.top,
  },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: theme.layout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: theme.layout.gutter,
    paddingTop: { xs: theme.space.s5, md: theme.space.s7 },
    paddingBottom: theme.layout.section,
    gap: theme.layout.section,
  },
}));

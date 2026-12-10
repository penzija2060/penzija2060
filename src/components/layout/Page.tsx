import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { useScrollToHash } from "@/hooks/useScrollToHash";

import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";

type Props = {
  children: ReactNode;
  // A band across the whole width between the header and the column (the home page's hero, whose
  // ghost year sits at the edge of the page, not of the column). The column then starts one
  // section gap below it, like every section after it.
  banner?: ReactNode;
};

// Header, a centred content column and the footer, scrolling as one page.
export default function Page({ children, banner }: Props) {
  // The page scrolls inside this container, so a link to an anchor (`/za-nas#greska`) is followed
  // by hand.
  useScrollToHash();

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
      <View role="banner">
        <SiteHeader />
      </View>
      <View role="main" nativeID="page" style={styles.main}>
        {/* Two levers for a reader that keeps only the best block of the page (Readability): an id
            it weighs as content ("page", +25) on <main>, and a <section> around the whole page,
            whose score (all its text) goes to its parent. Together <main> wins, and the heading,
            the cards and the updated line are kept, not just the best-scoring block. */}
        <View role="region" style={styles.main}>
          {banner}
          <View style={styles.content(banner !== undefined)}>{children}</View>
        </View>
      </View>
      <View role="contentinfo">
        <SiteFooter />
      </View>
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
  main: {
    flexGrow: 1,
  },
  content: (hasBanner: boolean) => ({
    flexGrow: 1,
    width: "100%",
    maxWidth: theme.layout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: theme.layout.gutter,
    paddingTop: hasBanner ? theme.layout.section : { xs: theme.space.s5, md: theme.space.s7 },
    paddingBottom: theme.layout.section,
    gap: theme.layout.section,
  }),
}));

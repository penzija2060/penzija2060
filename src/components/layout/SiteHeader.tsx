import { Link, type Href } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import Wordmark from "@/components/ui/Wordmark";

export type NavLink = { href: Href; label: string };

// The wordmark on the left, the links on the right (wrapping on phones). The links and the
// language toggle come from the caller, so the header holds no text of its own: Task 3 passes the
// translated links and `LanguageToggle`.
export default function SiteHeader({
  links = [],
  languageToggle,
}: {
  links?: NavLink[];
  languageToggle?: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      <View style={styles.inner}>
        <Link href="/">
          <View style={styles.home}>
            <Wordmark />
          </View>
        </Link>
        <View role="navigation" style={styles.nav}>
          {links.map(({ href, label }) => (
            <Link key={label} href={href}>
              <View style={styles.link}>
                <Text variant="label">{label}</Text>
              </View>
            </Link>
          ))}
          {languageToggle}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: {
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  inner: {
    width: "100%",
    maxWidth: theme.layout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: theme.layout.gutter,
    paddingVertical: 14,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.space.s4,
  },
  home: {
    minHeight: 44,
    justifyContent: "center",
  },
  nav: {
    maxWidth: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.space.s1,
  },
  link: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: theme.space.s3,
  },
}));

import { Link } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";

import type { NavLink } from "./SiteHeader";

// One caption line and links that wrap within the screen. Both come from the caller; Task 14
// fills them in.
export default function SiteFooter({
  caption,
  links = [],
}: {
  caption?: string;
  links?: NavLink[];
}) {
  return (
    <View style={styles.bar}>
      <View style={styles.inner}>
        {caption ? <Text variant="caption">{caption}</Text> : null}
        <View role="list" style={styles.links}>
          {links.map(({ href, label }) => (
            <View role="listitem" key={label}>
              <Link href={href}>
                <View style={styles.linkBox}>
                  <Text variant="caption">{label}</Text>
                </View>
              </Link>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: {
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  inner: {
    width: "100%",
    maxWidth: theme.layout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: theme.layout.gutter,
    paddingVertical: 28,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.space.s4,
  },
  // Wraps within the screen on phones instead of running past its edge.
  links: {
    flexShrink: 1,
    maxWidth: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: theme.space.s4,
  },
  linkBox: {
    minHeight: 32,
    justifyContent: "center",
  },
}));

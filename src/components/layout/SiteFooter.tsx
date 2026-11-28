import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";
import { FOOTER } from "@/navigation/nav";

// One caption line and the footer links, which wrap within the screen. The links are the `FOOTER`
// constant (Task 14 fills it); the list is left out while it is empty.
export default function SiteFooter() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <View style={styles.bar}>
      <View style={styles.inner}>
        <Text variant="caption">{t("footer.about")}</Text>
        {FOOTER.length > 0 ? (
          <View role="list" style={styles.links}>
            {FOOTER.map(({ label, href }) => (
              <View role="listitem" key={href}>
                <Link href={localizedHref(href, language) as Href}>
                  <View style={styles.linkBox}>
                    <Text variant="caption">{t(label)}</Text>
                  </View>
                </Link>
              </View>
            ))}
          </View>
        ) : null}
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

import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import Wordmark from "@/components/ui/Wordmark";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";
import { NAV } from "@/navigation/nav";

import LanguageToggle from "./LanguageToggle";

// The wordmark on the left, the links and the language toggle on the right (wrapping on phones).
// Routes are typed, and a localized path is a plain string, hence the `Href` casts.
export default function SiteHeader() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <View style={styles.bar}>
      <View style={styles.inner}>
        <Link href={localizedHref("/", language) as Href} aria-label={t("nav.home")}>
          <View style={styles.home}>
            <Wordmark />
          </View>
        </Link>
        <View role="navigation" aria-label={t("nav.label")} style={styles.nav}>
          {NAV.map(({ key, href }) => (
            <Link key={key} href={localizedHref(href, language) as Href}>
              <View style={styles.link}>
                <Text variant="label">{t(`nav.${key}`)}</Text>
              </View>
            </Link>
          ))}
          <LanguageToggle />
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

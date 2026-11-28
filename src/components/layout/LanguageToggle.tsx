import { useRouter, usePathname, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";
import { languageCodes, languages, type Language } from "@/i18n/languages";
import { localizedHref } from "@/i18n/route";

// Two pills that move to the same page in the other language. `localizedHref` swaps the /en
// prefix and carries the query and hash over; they are read from the address bar when pressed,
// not from `useGlobalSearchParams`, because that hook also returns a dynamic route's own params
// (`/recept/3` has `n=3`), which would end up in the query string.
export default function LanguageToggle() {
  const { t } = useTranslation();
  const language = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const switchTo = (code: Language) => {
    if (code === language) return;
    const { search, hash } = Platform.OS === "web" ? window.location : { search: "", hash: "" };
    router.replace(localizedHref(`${pathname}${search}${hash}`, code) as Href);
  };

  return (
    <View style={styles.group} role="group" aria-label={t("app.language")}>
      {languageCodes.map((code) => {
        const pressed = code === language;
        return (
          <Pressable
            key={code}
            role="button"
            aria-pressed={pressed}
            onPress={() => switchTo(code)}
            style={styles.option(pressed)}
          >
            <Text style={styles.label(pressed)}>{languages[code].label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: {
    flexDirection: "row",
    gap: 2,
    padding: 3,
    borderWidth: 1.5,
    borderColor: theme.colors.line,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.card,
  },
  option: (pressed: boolean) => ({
    minHeight: 36,
    minWidth: 44,
    paddingHorizontal: theme.space.s3,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.pill,
    backgroundColor: pressed ? theme.colors.primary : "transparent",
    _web: { cursor: "pointer" },
  }),
  label: (pressed: boolean) => ({
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
    color: pressed ? theme.colors.onPrimary : theme.colors.muted,
  }),
}));

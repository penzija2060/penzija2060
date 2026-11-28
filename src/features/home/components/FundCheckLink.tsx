import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { MAPAS_FUND_CHECK } from "@/lib/links";

// React Native Web renders `href` as an anchor and reads `hrefAttrs` for its target and rel; a
// Link's own `target` and `rel` do not reach a Pressable child (see ExternalButton).
const NEW_TAB: object = { hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } };

// "Check which fund you are in": the one thing a visitor can do without joining, on the MAPAS site.
export default function FundCheckLink() {
  const { t } = useTranslation();

  return (
    <Link href={MAPAS_FUND_CHECK as Href} asChild>
      <Pressable role="link" {...NEW_TAB} style={styles.link}>
        <Text variant="label" style={styles.label}>
          {t("home.checkFund")}
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create((theme) => ({
  link: {
    alignSelf: "flex-start",
    minHeight: 44,
    justifyContent: "center",
  },
  label: {
    color: theme.colors.primary,
    _web: { textDecorationLine: "underline", cursor: "pointer" },
  },
}));

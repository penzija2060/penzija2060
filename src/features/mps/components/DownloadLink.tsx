import { createElement } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import Icon from "@/components/ui/Icon";
import Text from "@/components/ui/Text";

import { MPS_CSV_FILENAME, mpsCsvHref } from "../utils/csvFile";

// The browser draws the anchor itself, so it takes a plain attribute, not a Unistyles style.
const LINK_STYLE = { textDecoration: "none", alignSelf: "flex-start" } as const;

// "Преземи CSV": a plain `<a download>` to the file of the table as it is filtered now. The file is
// a route of the server (`/api/csv/pratenici`), so the browser downloads it without the page's
// script, and the same address can be shared.
export default function DownloadLink({ party }: { party: string | null }) {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  if (Platform.OS !== "web") return null;
  return createElement(
    "a",
    { href: mpsCsvHref(party), download: MPS_CSV_FILENAME, style: LINK_STYLE },
    <View style={styles.link}>
      <Icon name="download" color={theme.colors.primary} size={16} strokeWidth={2.2} />
      <Text variant="label" style={styles.label}>
        {t("mps.download")}
      </Text>
    </View>,
  );
}

const styles = StyleSheet.create((theme) => ({
  link: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.s2,
  },
  label: {
    color: theme.colors.primary,
    _web: { textDecorationLine: "underline", cursor: "pointer" },
  },
}));

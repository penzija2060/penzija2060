import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";

import { displayHost } from "../utils/host";

// React Native Web renders `href` as an anchor and reads `hrefAttrs` for its target and rel (see
// ExternalButton). The address was typed by the signer, so it is not followed by search engines.
const NEW_TAB: object = {
  hrefAttrs: { target: "_blank", rel: "noopener noreferrer nofollow" },
};

// An endorsement's website, shown as its host and opened in a new tab.
export default function SiteLink({ url }: { url: string }) {
  const { t } = useTranslation();
  const host = displayHost(url);

  return (
    <Link href={url as Href} asChild>
      <Pressable
        role="link"
        aria-label={`${host}, ${t("common.external")}`}
        {...NEW_TAB}
        style={styles.link}
      >
        <Text variant="label" style={styles.label}>
          {host}
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create((theme) => ({
  link: {
    alignSelf: "flex-start",
    minHeight: 32,
    justifyContent: "center",
  },
  label: {
    color: theme.colors.primary,
    _web: { textDecorationLine: "underline", cursor: "pointer" },
  },
}));

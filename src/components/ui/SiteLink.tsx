import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { displayHost, isWebAddress } from "@/lib/webAddress";

import Text from "./Text";

// React Native Web renders `href` as an anchor and reads `hrefAttrs` for its target and rel (see
// ExternalButton). The address was typed by the signer, so it is not followed by search engines.
const NEW_TAB: object = {
  hrefAttrs: { target: "_blank", rel: "noopener noreferrer nofollow" },
};

type Props = {
  url: string;
  // What the link says; the address's host when there is none (an endorsement's website).
  label?: string;
  // What a screen reader says besides the label; the host when there is none.
  description?: string;
  // "mono" for a source line set in the figures' face (dates, hosts); the label face otherwise.
  variant?: "label" | "mono";
};

// A link to another site, opened in a new tab. An address that is not http(s) is shown as plain
// text, never as a link (a second line of defence: the allies form refuses them, the review page
// checks them and the sources page only lists ones the registry holds, but this does not rely on
// any of them).
export default function SiteLink({ url, label, description, variant = "label" }: Props) {
  const { t } = useTranslation();
  const host = displayHost(url);

  if (!isWebAddress(url)) {
    return (
      <Text variant={variant} style={styles.plain}>
        {url}
      </Text>
    );
  }

  return (
    <Link href={url as Href} asChild>
      <Pressable
        role="link"
        aria-label={`${label ?? host}${description ? `: ${description}` : ""}, ${t("common.external")}`}
        {...NEW_TAB}
        style={styles.link}
      >
        <Text variant={variant} style={styles.label}>
          {label ?? host}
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
  plain: {
    alignSelf: "flex-start",
  },
  label: {
    color: theme.colors.primary,
    _web: { textDecorationLine: "underline", cursor: "pointer" },
  },
}));

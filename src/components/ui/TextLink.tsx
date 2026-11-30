import { Link, type Href } from "expo-router";
import { Pressable } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

import Text from "./Text";

type Props = {
  // The Macedonian path, with its anchor if it has one (`/presmetaj#pretpostavki`): the link goes
  // to the page in the language the visitor is reading.
  href: string;
  label: string;
};

// A link to another page of this site, set as a line of text.
export default function TextLink({ href, label }: Props) {
  const language = useLanguage();

  return (
    <Link href={localizedHref(href, language) as Href} asChild>
      <Pressable role="link" style={styles.link}>
        <Text variant="label" style={styles.label}>
          {label}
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

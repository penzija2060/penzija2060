import { Link, type Href } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Button from "@/components/ui/Button";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";

type Props = {
  title: string;
  text: string;
  action: { label: string; href: Href };
};

// The dark slate band, used only for the founding group. Its button is white.
export default function Band({ title, text, action }: Props) {
  return (
    <View style={styles.band}>
      <View style={styles.copy}>
        <Heading level="h2" style={styles.title}>
          {title}
        </Heading>
        <Text style={styles.text}>{text}</Text>
      </View>
      <Link href={action.href} asChild>
        <Button variant="onDark" label={action.label} />
      </Link>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  band: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.space.s5,
    padding: { xs: theme.space.s5, md: theme.space.s7 },
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.primary,
  },
  copy: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: { xs: "auto", md: 480 },
    gap: 10,
  },
  title: {
    color: theme.colors.onPrimary,
  },
  text: {
    maxWidth: 560,
    color: theme.colors.onPrimaryMuted,
  },
}));

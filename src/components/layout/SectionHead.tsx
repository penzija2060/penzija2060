import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";

type Props = {
  title: string;
  lead?: string;
  // Sits on the right, wrapping under the copy on phones (a score, a switch).
  aside?: ReactNode;
};

export default function SectionHead({ title, lead, aside }: Props) {
  return (
    <View style={styles.head}>
      <View style={styles.copy}>
        <Heading level="h2">{title}</Heading>
        {lead ? <Text style={styles.lead}>{lead}</Text> : null}
      </View>
      {aside}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: theme.space.s5,
    // Section title to content: 32 (spec section 6).
    marginBottom: theme.space.s6,
  },
  copy: {
    flexShrink: 1,
    minWidth: 0,
    gap: theme.space.s3,
    maxWidth: 640,
  },
  lead: {
    ...theme.typography.lead,
    color: theme.colors.body,
  },
}));

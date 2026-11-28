import "@/bootstrap";

import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

// Placeholder until the home page (calculator first) is built.
export default function Home() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Пензија 2060</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.space.s5,
  },
  title: {
    fontFamily: theme.fonts.body,
    fontWeight: "800",
    color: theme.colors.ink,
    ...theme.typography.h1,
  },
}));

import "@/bootstrap";

import { Link } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

// A plain placeholder until the strings go through i18n and the page gets the shared chrome.
export default function NotFound() {
  return (
    <View style={styles.screen}>
      <Link href="/">Назад на почетната</Link>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.space.s5,
    backgroundColor: theme.colors.background,
  },
}));

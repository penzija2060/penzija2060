import "@/bootstrap";

import { Slot } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

// Head tags come from each route's generateMetadata (server) and DocumentTitle (client).
export default function RootLayout() {
  return (
    <View style={styles.root}>
      <Slot />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
}));

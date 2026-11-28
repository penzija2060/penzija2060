import "@/bootstrap";

import { Slot } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import LanguageProvider from "@/i18n/provider";

// Head tags come from each route's generateMetadata (server) and DocumentTitle (client). The
// language is the URL's, so the provider sits above every page, the not-found screen included.
export default function RootLayout() {
  return (
    <LanguageProvider>
      <View style={styles.root}>
        <Slot />
      </View>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
}));

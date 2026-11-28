import { useEffect } from "react";
import { Platform } from "react-native";

// The tab title after client-side navigation. The server sends the right <title> through each
// route's generateMetadata; expo-router's <Head> did not update it when moving between pages.
export default function DocumentTitle({ title }: { title: string }) {
  useEffect(() => {
    if (Platform.OS === "web") document.title = title;
  }, [title]);
  return null;
}

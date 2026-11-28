import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import BrandNumber from "./BrandNumber";
import Text from "./Text";

// "Пензија" in Onest 800 and "2060" as the brand number, on one baseline.
export default function Wordmark({ size = 20 }: { size?: number }) {
  return (
    <View style={styles.box}>
      <Text style={styles.name(size)}>Пензија</Text>
      <BrandNumber size={size}>2060</BrandNumber>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  box: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: theme.space.s2,
  },
  name: (size: number) => ({
    fontWeight: "800",
    fontSize: size,
    lineHeight: size,
    letterSpacing: -0.02 * size,
  }),
}));

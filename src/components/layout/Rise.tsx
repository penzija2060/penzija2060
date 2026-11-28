import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { RISE_ANIMATION } from "@/theme/keyframes";

type Props = {
  children: ReactNode;
  delayMs?: number;
};

// A one-time entrance: opacity 0 to 1 and a 14 px rise, 600 ms. CSS only (the keyframes are in
// the base CSS of +html.tsx), so it plays from the server HTML. Nothing animates when the visitor
// asked for less motion, and on native the `_web` style is ignored.
export default function Rise({ children, delayMs = 0 }: Props) {
  const reducedMotion = useReducedMotion();

  return <View style={reducedMotion ? undefined : styles.rise(delayMs)}>{children}</View>;
}

const styles = StyleSheet.create({
  rise: (delayMs: number) => ({
    _web: {
      animationName: RISE_ANIMATION,
      animationDuration: "600ms",
      animationDelay: `${delayMs}ms`,
      animationFillMode: "both",
      animationTimingFunction: "ease-out",
    },
  }),
});

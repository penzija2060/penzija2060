import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import BrandNumber from "@/components/ui/BrandNumber";

// Phone, tablet and desktop sizes (spec section 6). The offsets are the mock's, in em of the size:
// the number hangs 0.26 em above the hero and 0.03 em past its right edge (a little more on the
// phone, where it is smaller), and the band it sits in crops it.
const SIZE = { xs: 180, md: 280, lg: 400 } as const;

// A faint "2060" behind the hero, top right. Decoration only: hidden from assistive technology,
// not selectable, and it takes no clicks.
export default function GhostYear() {
  return (
    <View aria-hidden pointerEvents="none" style={styles.ghost}>
      <BrandNumber size={SIZE} color="ghost" spacing={-0.04} style={styles.number}>
        2060
      </BrandNumber>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  ghost: {
    position: "absolute",
    zIndex: 0,
    top: {
      xs: Math.round(-0.12 * SIZE.xs),
      md: Math.round(-0.2 * SIZE.md),
      lg: Math.round(-0.26 * SIZE.lg),
    },
    right: {
      xs: Math.round(-0.1 * SIZE.xs),
      md: Math.round(-0.03 * SIZE.md),
      lg: Math.round(-0.03 * SIZE.lg),
    },
    _web: { userSelect: "none" },
  },
  number: {
    // The lighter tint on phones.
    color: { xs: theme.colors.ghostPhone, md: theme.colors.ghost },
  },
}));

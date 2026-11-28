// Unistyles needs its native module, which Jest does not have: use the library's mocks, then give
// them the app's theme and breakpoints (src/unistyles.ts does this for the real runtime).
import "react-native-unistyles/mocks";

import { StyleSheet } from "react-native-unistyles";

import { breakpoints, lightTheme } from "@/theme/theme";

StyleSheet.configure({ themes: { light: lightTheme }, breakpoints });

import { StyleSheet, UnistylesRuntime } from "react-native-unistyles";
import { hydrateServerUnistyles } from "react-native-unistyles/server";

import { type AppTheme, breakpoints, INITIAL_THEME, lightTheme } from "@/theme/theme";

type AppBreakpoints = typeof breakpoints;

declare module "react-native-unistyles" {
  export interface UnistylesThemes {
    light: AppTheme;
  }
  // oxlint-disable-next-line typescript/no-empty-object-type -- augmentation has to extend an interface
  export interface UnistylesBreakpoints extends AppBreakpoints {}
}

StyleSheet.configure({
  themes: { light: lightTheme },
  breakpoints,
  settings: { initialTheme: INITIAL_THEME },
});

// configure() is ignored once Unistyles is set up, so a running dev server keeps the theme it
// started with: a token added since then is undefined in every stylesheet ("reading 'fontSize'").
// When this module runs again after theme.ts changed, hand Unistyles the current theme.
if (__DEV__ && UnistylesRuntime.getTheme("light") !== lightTheme) {
  UnistylesRuntime.updateTheme("light", () => lightTheme);
}

// The server put the page's CSS into the HTML (ServerStyles in app/+html.tsx); tell the client
// registry which rules are already there, so it does not insert them again.
if (
  typeof window !== "undefined" &&
  typeof document !== "undefined" &&
  "__UNISTYLES_STATE__" in window
) {
  hydrateServerUnistyles();
}

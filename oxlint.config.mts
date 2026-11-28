import rnxKit from "@rnx-kit/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [rnxKit],
  env: { builtin: true },
  rules: {
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "error",
    "typescript/array-type": ["error", { default: "array" }],
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "error",
  },
  ignorePatterns: ["dist/**", ".expo/**", "expo-env.d.ts", "drizzle/**"],
});

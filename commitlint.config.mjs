export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // `content:` commits carry editorial text (the ten steps, the UI strings, the changelog), as
    // the plan's Task 19 expects; everything else keeps the conventional types.
    "type-enum": [
      2,
      "always",
      [
        "build",
        "chore",
        "ci",
        "content",
        "docs",
        "feat",
        "fix",
        "perf",
        "refactor",
        "revert",
        "style",
        "test",
      ],
    ],
  },
};

const moduleNameMapper = { "^@/(.*)$": "<rootDir>/src/$1" };

module.exports = {
  projects: [
    {
      displayName: "app",
      preset: "jest-expo",
      setupFiles: ["<rootDir>/jest.setup.ts"],
      moduleNameMapper,
      testPathIgnorePatterns: ["/node_modules/", "\\.db\\.test\\.ts$", "/src/test/__tests__/"],
    },
    {
      // PGlite loads its WebAssembly with a dynamic import, which needs plain Node
      // (run with NODE_OPTIONS=--experimental-vm-modules, set in the test script).
      displayName: "db",
      testEnvironment: "node",
      moduleNameMapper,
      transform: { "^.+\\.tsx?$": ["babel-jest", { presets: ["babel-preset-expo"] }] },
      testMatch: ["**/*.db.test.ts", "**/src/test/__tests__/*.test.ts"],
    },
  ],
};

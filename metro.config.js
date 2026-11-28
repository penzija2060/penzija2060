// Expo's Metro defaults, plus folders that are not app code: the build output and the working
// files of the review spreadsheets. Without this, every change in them makes the dev server rebuild.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");
const { withUnistylesConfig } = require("react-native-unistyles/metro");

const IGNORED = ["dist", "review"];
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const config = getDefaultConfig(__dirname);
config.resolver.blockList = [
  ...[config.resolver.blockList].flat().filter(Boolean),
  ...IGNORED.map((dir) => new RegExp(`^${escape(path.join(__dirname, dir))}[/\\\\]`)),
];

// Unistyles' Metro integration (replaces its deprecated Babel plugin): every `react-native` import,
// also from node_modules, resolves to Unistyles components.
module.exports = withUnistylesConfig(config);

// linkedom's CommonJS build requires cssomnom/parse, which is ES-module only; Jest's own `require` refuses
// that outside native ESM mode. Node 24's real `require` loads it synchronously, so linkedom gets
// the module through it (mapped in jest.config.js, app project).
// Jest hands out its own `node:module`, whose createRequire is Jest's again; the real one is below.
const { createRequire } = process.getBuiltinModule("node:module");

module.exports = { ...createRequire(require.resolve("linkedom"))("cssomnom/parse") };

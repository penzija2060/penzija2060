# Пензија 2060

A civic campaign site, Macedonian first and English second, for reforming the Macedonian pension system: a calculator, the ten-step recipe, the path, allies and MPs, and a double opt-in supporter pledge. Every number is dated and linked to its source. Not a party, not a pension company, no money from either.

## Run it

```bash
pnpm install
pnpm web                         # dev server
cp .env.example .env.local       # fill in the values you need (names only in the example)
pnpm check                       # lint, format check, typecheck, tests
pnpm export:web && npx expo serve  # production build locally
```

## Layout

- `src/app/`: routes only (Expo Router, server rendering)
- `src/theme/`: design tokens (`theme.ts`), the only place colours and spacing are defined
- `src/test/`: test helpers
- `docs/`: the design spec, the implementation plan and the research notes

Design spec: [docs/superpowers/specs/2026-11-28-penzija-2060-design.md](docs/superpowers/specs/2026-11-28-penzija-2060-design.md). Project rules: [CLAUDE.md](CLAUDE.md).

## Licences

Code: MIT ([LICENSE](LICENSE)). Content (texts, graphics, share cards): CC BY 4.0 ([LICENSE-content.md](LICENSE-content.md)).

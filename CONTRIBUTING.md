# Contributing to Abyssal Pantheon

## Setup

Node.js 22+ and npm.

```sh
git clone https://github.com/tdouillard/abyssal-pantheon.git
cd abyssal-pantheon
npm install
npm run dev        # http://localhost:5173
```

## Workflow

1. Branch from `dev` (the default branch): `feat/<topic>`, `fix/<topic>`, `docs/<topic>` or `chore/<topic>`. Open the PR into `dev`.
2. Keep one topic per PR.
3. Before every commit, `npm run check` passes (ESLint with zero warnings, `tsc --noEmit`, Vitest).
4. Coverage does not drop: compare `npm run test:coverage` before and after. The `coverage` badge in the README shows the last run on `dev`.
5. Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `chore:`, `ci:`, `test:`, `refactor:`.
6. Open a PR with a short description. For UI changes, add a screenshot and refresh `screenshots/` (1280×800 PNGs of the running app).
7. A change players can notice adds a version at the top of [CHANGELOG.md](CHANGELOG.md) in the same PR (feature = minor, fix = patch; docs, CI and internal changes need none), and sets it in `package.json`, `package-lock.json` and `desktop/package.json`. CI checks both.

## Code standards

The full rules are in [AGENTS.md](AGENTS.md) (*code_standards*). In short:

- `src/core/` is deterministic, seedable and free of DOM; it never imports from `ui`, `render` or `platform`.
- Content is data-driven: a new unit, trait, item, augment, boss or story is a data entry in `src/data/` plus an optional effect module. See [ARCHITECTURE.md](ARCHITECTURE.md).
- Files stay under 300 lines (hard cap 500), functions under about 40 lines.
- No raw strings or magic numbers in logic: IDs come from `as const` objects or unions, text from `src/i18n/`, numbers from `src/config/`.
- No `any`; exported functions have explicit return types; loaded data is validated with zod.
- Styles use CSS variables and design tokens.
- Run `npm run audit` for the standards scan and `npm run format` for Prettier.

## Design changes

New systems, screens or visual styles start with a small example or an HTML mockup in `mockups/<topic>/index.html`, approved before the real implementation (see the example-first and mockup rules in [AGENTS.md](AGENTS.md)).

## Balance

After a change to waves, bosses or the economy, run `npm run balance` and keep the win rate between 30 and 50%. Change one knob at a time; the knobs are listed in the README (*Balance tuning*).

## Assets

Only generated or redistributable assets. Record provenance in `src/assets/manifest.ts` and the license in [assets/CREDITS.md](assets/CREDITS.md).

## Don't

- Remove the Hub badge or the `<!-- hub: ... -->` comment from the README.
- Commit secrets, `dist/`, `out/`, `coverage/` or `desktop/out/`.
- Add a dependency without a reason in the PR.

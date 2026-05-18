# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` — Vite dev server on port 3000 (`BROWSER=none WDS_SOCKET_PORT=0` are set for the Codespaces environment; don't strip them)
- `npm run build` — production build
- `npm run preview` — preview the production build
- `npm test` — run Vitest (watch mode by default)
- `npm test -- run` — single non-watch run (useful for CI / one-shot checks)
- `npm test -- src/App.test.jsx` — run a single test file
- `npm test -- -t "renders learn react link"` — filter by test name

There is no lint script wired up despite `eslintConfig` being present in `package.json`.

## Architecture

- **Build tool: Vite** (not Create React App, despite the README's CRA-style language and links). Entry point is `index.html` → `src/index.jsx` → `src/App.jsx`. React 18 with `createRoot` and `StrictMode`.
- **Testing: Vitest** with `jsdom` environment and `globals: true`, configured inline in `vite.config.js` (no separate `vitest.config`). Tests live alongside source as `*.test.jsx` and import explicitly from `vitest` (the `globals: true` setting means `test`/`expect` can also be used without import).
- `src/setupTests.js` exists and imports `@testing-library/jest-dom`, but it is **not** referenced from `vite.config.js`'s `test.setupFiles`. If jest-dom matchers (e.g. `toBeInTheDocument`) are needed, wire it in there.
- `jsconfig.json` only sets `moduleResolution: node` — there are no path aliases configured.
- Codespaces devcontainer is defined in `.devcontainer/devcontainer.json`; `.vscode/launch.json` provides VS Code debug configs.

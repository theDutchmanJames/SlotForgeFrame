# TypeScript plan

**Done** (2026-12-01): every phase below is finished; `npm run typecheck` reports 0 errors.

Frame moves from JavaScript to TypeScript the way Circuit, Livery, Telemetry and Decals did: TypeScript 7.0.2
(exact), `"strict": true` in every config plus `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns` and
`noFallthroughCasesInSwitch`, and `npm run typecheck` at 0 errors.

## How it runs

- **The page** (`src/**/*.ts`): Vite already strips types, so the build stays as it is. Imports name the `.ts` files
  (`import { find } from './model.ts'`), so Node can load the same files in the unit tests.
- **Node and Electron** (both Node 24) run `.ts` / `.cts` directly by stripping types. So only erasable TypeScript is
  used (`erasableSyntaxOnly`): no enums, no namespaces with code, no parameter properties.
- **Desktop** (`desktop/*.cts`): main, the library, the update check and the scripts are CommonJS TypeScript that
  Electron runs as they are, including in the packaged app. The preload runs in Electron's sandbox, which cannot
  strip types, so `npm run build` writes `desktop/preload.cts` out as `desktop/preload.cjs` (generated, not in git).
- **Tests**: the unit tests of the page modules are ES modules (`tests/*.test.ts`, and the browser test
  `tests/browser.ts`) because the modules they test are; the desktop tests, the start-up test and the desktop scripts
  are `.cts`. Node runs them all directly.

## Configs

- `tsconfig.base.json`: the shared strict options.
- `tsconfig.json`: the page (`src/`), with DOM types and `vite/client`.
- `tsconfig.desktop.json`: `desktop/*.cts` with Node and Electron types.
- `tsconfig.tools.json`: the tests, `tools/` and `vite.config.ts`, with Node types.
- `npm run typecheck` runs all three.

## Phases

Each phase ends with `npm test`, `npm run test:desktop`, `npm run test:ui` and `npm run typecheck` passing, and a
local commit.

1. **Toolchain.** TypeScript 7.0.2, `@types/node`, `@types/three`; the configs and `npm run typecheck`. Rename every
   page file to `.ts` and every import to match, each file starting with `// @ts-nocheck`, so strict mode is on from
   the start and the files are typed one by one.
2. **Page modules.** Remove `// @ts-nocheck` from each module and type it: model, components, library-core,
   inserts, wings, onepiece, the geometry modules (`stl`, `stl-read`, `mesh-measure`, `clearance`, `engine`, the
   worker), feature tools, help and its articles, home, app-theme, anvil, update-ui, dialogs, viewport3d, editor
   modules.
3. **`main.ts`**, the app itself.
4. **Desktop.** `main`, `preload`, `library`, `update-check`, `make-icons` and `smoke` to `.cts`; preload build;
   electron-builder ships the `.cts` files. The smoke test stubs `shell.openExternal`, `openPath`,
   `showItemInFolder` and the dialogs, and runs on a throwaway profile.
5. **Tests and scripts.** `tests/*.test.ts`, the browser test and its checks, `desktop/*.test.cts`,
   `tools/jivko-pack.ts`, `vite.config.ts`.

## How the conversion was checked

Each module, test and desktop file, with its types stripped, was compared with the JavaScript it replaced. Apart from
brackets left by casts, they differ only by unused imports, locals and bindings removed (none had side effects),
unused parameters renamed with `_`, a duplicate `screw` entry removed from `RANGE` in `model.ts` (the same value),
a cast in place of a small helper, and, in the start-up test, the stubs of the shell's windows and dialogs.

## Places strict mode flagged

Kept as they were (behaviour unchanged), each marked `// NOTE: possibly` in the code:

- `desktop/update-check.cts`: a release remembered from before, with no usable GitHub homepage now, gives a
  `github.com/null` link. Circuit has since fixed this by refusing with `NO_REPOSITORY`.
- `src/model.ts` `podLayout`: the width the motor needs was worked out but never used.
- `src/feature-tools.ts` `operateSelection`: group, copy and mirror need `newId`, which is optional.
- `src/inserts.ts` `outerOf`: a layer of nuts has no points, so it never counts as standing on the outer ring.
- `src/home.ts` `renderHome`: the carry-on card works out how far the design stands but does not show it.
- `src/main.ts`, the insert pattern gallery: a `base` that is always replaced by the preset's own.

## JavaScript that stays

- `src/jivko.js` and `src/geometry/jivko-meshes.js`: generated data (written by `tools/jivko-pack.ts`), typed by a
  `.d.ts` beside each.
- `desktop/preload.cjs`: generated from `desktop/preload.cts` by the build.
- The build output (`dist/`).

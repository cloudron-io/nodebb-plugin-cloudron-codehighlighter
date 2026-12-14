# NodeBB Plugin Standards Audit

This document audits **nodebb-plugin-cloudron-codehighlighter** against the [NodeBB developer docs](https://docs.nodebb.org/development/), the [nodebb-plugin-quickstart](https://github.com/NodeBB/nodebb-plugin-quickstart) template, and the upstream code it styles and hooks into: `nodebb-theme-harmony`, Bootswatch, `nodebb-plugin-markdown` and highlight.js. References: [plugins](https://docs.nodebb.org/development/plugins/), [plugin.json](https://docs.nodebb.org/development/plugins/plugin.json/), [hooks](https://docs.nodebb.org/development/plugins/hooks/), [statics](https://docs.nodebb.org/development/plugins/statics/), [libraries](https://docs.nodebb.org/development/plugins/libraries/), [i18n](https://docs.nodebb.org/development/i18n/), [style guide](https://docs.nodebb.org/development/style-guide/), [quickstart](https://docs.nodebb.org/development/quickstart/), [themes](https://docs.nodebb.org/development/themes/).

## How this audit was done

- The nine doc pages above were read on 2026-12-14. The themes page still describes LESS and Persona; current core is the reference where they differ.
- Quickstart `master` at `6d5c872`: `eslint.config.mjs` and `package.json`.
- Upstream sources: NodeBB core v4.17.0 (`src/meta/css.js`, `src/meta/languages.js`, `public/src/app.js`), `nodebb-theme-harmony` 3.3.16 (`scss/skins.scss`, `scss/common.scss`), `nodebb-plugin-markdown` 13.3.1 at `dfe215d` (`public/js/client.js`, `public/js/markdown.js`, `public/scss/default.scss`, `index.js`), `highlightjs-line-numbers.js` 2.9.1, the Bootswatch 5.3.8 `_variables.scss` of every skin, and all 67 top-level `highlight.js` 11.4.0 themes.
- Live forum, read on 2026-12-14: `/api/config`, the home page HTML and `/assets/client-darkly.css`.
- Every file in `library.js`, `public/`, `scss/`, `data/`, `languages/`, `preview/`, `scripts/` and `test/` was read.
- `npm run lint`, `npm test`, `npm run check-links`, `npm run preview` and `npm run check` were run.
- End to end in the `ghcr.io/nodebb/nodebb:latest` image (NodeBB 4.17.0, markdown 13.3.1, Harmony 3.3.17) on Redis, with the forum's markdown settings. A Playwright script posted bash, plaintext and `env` blocks. It then checked computed colours and line numbers on no skin, Darkly and Flatly, plus the hint bubble, Escape, the external-link icon, the composer preview and the late-load path (finding 3).

Started from `main` at `0a7f594`.

---

## Findings

| # | Severity | Finding | Status |
|---|----------|---------|--------|
| 1 | High | Code text white on a light background in line-numbered blocks on Darkly, Superhero, Solar and Quartz ([forum topic 16414](https://forum.cloudron.io/topic/16414/multi-line-code-blocks-unreadable-in-darkly-skin-since-recent-update)) | Fixed |
| 2 | Medium | Dark skins got the light palette; the forum never sets `data-bs-theme` | Fixed |
| 3 | Medium | If the module loaded after the markdown plugin had highlighted, every line-numbered block collapsed into one line | Fixed |
| 4 | Low | `env`, `dotenv` and `conf` blocks got no line numbers, unlike `ini` | Fixed |
| 5 | Low | Line numbers, the dark `Docs ↗` link and the light `$CLOUDRON_*` tint were below WCAG AA | Fixed |
| 6 | Low | `hljs-code`, `hljs-formula` and `hljs-template-tag` took their colours from the ACP theme | Fixed |
| 7 | Low | The hint bubble could not be dismissed with Escape | Fixed |
| 8 | Info | `↗` rendered as a colour emoji | Fixed |
| 9 | Info | The bubble's `display: flex` beat `[hidden]` without Bootstrap's reboot | Fixed |
| 10 | Info | Client script used the global AMD `require()` instead of `app.require()` | Fixed |
| 11 | Info | No linter | Fixed |
| 12 | Info | `AGENTS.md` was in the package; it described the forum's dark mode wrongly | Fixed |
| 13 | Info | No licence | Fixed |
| 14 | Info | No Renovate | Accepted for now |
| 15 | Info | Some ACP highlight themes can override a few nested token colours | Accepted, documented in README |
| 16 | Info | Hints need a pointer or touch | Accepted |

### 1. White code text on Darkly, Superhero, Solar and Quartz

Harmony `scss/skins.scss`:

```scss
// table color fix, remove once https://github.com/thomaspark/bootswatch/issues/1276 is published
.skin-darkly, .skin-superhero, .skin-solar, .skin-quartz {
	table > :not(caption) > * > * { color: white; }
}
```

`highlightjs-line-numbers.js` renders each multi-line block as a `<table>`. That rule (specificity 0,1,3) set the code cells to white, on top of the plugin's light `--cr-bg`. Single-line blocks have no table, which matches the report.

**Fix:** `.markdown-highlight .hljs-ln-code { color: inherit; }` (0,2,0). On the test NodeBB with Darkly the cell went from `rgb(255, 255, 255)` to the code colour.

### 2. Dark skins used the light palette

The dark palette was keyed on `[data-bs-theme="dark"]`. The forum's `<html>` and `<body>` never carry it. Core sets it only in the ACP header (`src/views/admin/header.tpl`). On the forum, dark means a dark Bootswatch skin, `skin-<name>` on `<body>`. Core lists them in `getSkinSwitcherOptions()` (`src/meta/css.js`): cyborg, darkly, quartz, slate, solar, superhero, vapor. Their `$body-bg` luminance is 0.002 to 0.178; every light skin is 0.76 or higher.

**Fix:** those seven `skin-*` classes select the dark palette, the same pattern Harmony uses in `skins.scss`. `[data-bs-theme="dark"]` stays for Bootstrap's own colour mode and the preview. The stylesheet stays plain CSS, because `preview/build.js` inlines it unchanged.

A `$body-bg` luminance test in SCSS would also catch custom skins. It was not used because the preview has no Sass step, and the forum has no custom skins (the live switcher lists only Light and Dark).

### 3. Late load collapsed line-numbered blocks

`install()` handles the case where `window.hljs` already exists by re-highlighting with `block.textContent = block.textContent`. `highlightjs-line-numbers.js` stores each line in its own table row without the `\n` (`addLineNumbersBlockFor` in 2.9.1), so that text had no line breaks, and the line numbers were gone.

**Fix:** the text is rebuilt from the `td.hljs-ln-code` cells joined with `\n`, line numbers are added again with `hljs.lineNumbersBlock()`, and the markdown plugin's alias map is rebuilt. Tested by calling `install()` on a loaded topic: row counts stayed `[3, 2, 2]`.

### 4. No line numbers for `env`, `dotenv`, `conf`

The markdown plugin adds line numbers when `aliasMap.get(language)` is in `highlightLinesLanguageList`. `buildAliasMap()` reads `getLanguage(name).aliases`, and `hljs.registerAliases()` does not write to that array. So the aliases never reached the map, although `ini` is in the forum's list.

**Fix:** the plugin registers `ini` again with the three aliases in its definition. Tested: the `env` block has 2 rows.

### 5. Contrast

WCAG 2 contrast against the block background, before and after:

| Element | Before | After |
|---------|--------|-------|
| Line numbers, light / dark | 1.48 / 2.05 (`--cr-gutter`) | 4.63 / 5.57 (`--cr-muted`; the divider keeps `--cr-gutter`) |
| `Docs ↗` link on the dark bubble | 4.27 (`#0271b0`) | 4.85 (`#0268a3`) |
| `$CLOUDRON_*` on its light tint | 4.42 (12 % tint) | 4.62 (8 % tint) |

Every other token colour was already 4.5 or more in both palettes, including `diff` additions and deletions on their tints.

### 6. Token types without a colour

The 67 highlight.js themes style these classes that this plugin did not: `code` (2 grammars in 11.4.0), `template-tag` (3), `formula` (none, kept for completeness), the wrappers `class` and `function`, whose parts (keyword, title, params) are already coloured, `constructor`, `module`, `module-access`, `pattern-match` and `typing` (one grammar each), and the pre-v11 names `meta-keyword` and `meta-string` (no grammar). `code`, `formula` and `template-tag` now use the string, number and keyword colours. Before, a dark skin would have shown them in `a11y-light` colours on the dark background.

### 7. Escape

WCAG 1.4.13 asks for hover content that can be dismissed without moving the pointer. Escape now hides the bubble. Tested.

### 8. Emoji arrow

`↗` (U+2197) has an emoji presentation; Chromium on Linux drew it as a colour emoji. The string is now `Docs ↗︎` (text presentation selector).

### 9. `[hidden]`

`.cr-doc-tip { display: flex }` only stayed hidden because Bootstrap's reboot has `[hidden] { display: none !important }`. Added `.cr-doc-tip[hidden] { display: none }`.

### 10. `app.require`

Core defines `app.require` (`public/src/app.js:121`) and the quickstart uses it. `public/client.js` now uses it in an async IIFE.

### 11. Linter

Added `eslint.config.mjs` with `eslint-config-nodebb` server and public configs, as in the quickstart, plus the server config for `preview/`, `scripts/` and `test/`. `npm run lint` runs in CI. `@stylistic/eslint-plugin` is on 5.10.0, because 6.x warns about two deprecated rules that `eslint-config-nodebb` 2.0.7 still uses.

### 12. Package contents and AGENTS.md

`npm pack --dry-run` listed `AGENTS.md`. `.npmignore` now drops it, this file and `eslint.config.mjs`; the package holds only runtime files and the README.

`AGENTS.md` said the forum's dark mode is `data-bs-theme="dark"` on `<html>`; corrected to the skin classes, with the Harmony table rule and the alias detail from finding 4.

### 13. Licence

The repository was public with no `LICENSE` file and no `license` field.

**Fix:** AGPL-3.0-only, as in ticketding: `LICENSE` and `"license": "AGPL-3.0-only"` in `package.json`.

### 14. Renovate

No Renovate setup. `actions/setup-node` has v7.2.0 out (pinned v7.1.0; both pins match their tags). `highlight.js` must stay on the version `nodebb-plugin-markdown` pins, so a Renovate config needs a rule for it. Not set up for now.

### 15. Highlight theme precedence

This plugin's selectors are `.markdown-highlight .hljs-<token>` (0,2,0). A few themes style nested tokens with selectors of the same weight (for example `github`, `nord`, `atom-one-dark-reasonable`), and then load order decides. `a11y-light`, the forum's theme, has none. README says to keep it.

### 16. Pointer and touch only

The tokens are not focusable, so keyboard users get no bubble. The bubble only repeats what the docs say, and the code stays plain text. It has `role="tooltip"` and contains a link, which ARIA's tooltip pattern does not foresee.

---

## 1. plugin.json ([docs](https://docs.nodebb.org/development/plugins/plugin.json/))

| Requirement | Status | Notes |
|-------------|--------|-------|
| **id** | ✅ | `nodebb-plugin-cloudron-codehighlighter`, matches the npm name |
| **url** | ✅ | GitHub repository |
| **library** | ✅ | `./library.js` |
| **hooks** | ✅ | One hook, `filter:config.get` |
| **scss** | ✅ | `scss/cloudron-codehighlighter.scss`, compiled into every skin's `client-<skin>.css` (checked in `client-darkly.css` on the test NodeBB) |
| **scripts** | ✅ | `public/client.js` |
| **modules** | ✅ | `cloudron-codehighlighter.js`, an ES module bundled by core's webpack |
| **languages** | ✅ | `languages` |
| **staticDirs / templates / acpScripts / upgrades** | ⚪ | Not needed |

**Verdict:** Compliant.

## 2. package.json & nbbpm ([plugins](https://docs.nodebb.org/development/plugins/))

| Requirement | Status | Notes |
|-------------|--------|-------|
| **name** | ✅ | Prefixed `nodebb-plugin-` |
| **main** | ✅ | `library.js` |
| **nbbpm.compatibility** | ✅ | `^4.12.0`. Tested on 4.17.0 only |
| **dependencies** | ✅ | `highlight.js` 11.4.0, the version `nodebb-plugin-markdown` 13.3.1 pins; only language definitions are imported |
| **license** | ✅ | `AGPL-3.0-only` with `LICENSE` (finding 13) |
| **.npmignore** | ✅ | Finding 12 |

**Verdict:** Compliant.

## 3. Library

`getConfig` adds `data/hints.json` to `config.cloudronCodehighlighter` and returns the config, as the hooks doc requires for filters. Core fires `filter:config.get` with the config object (`src/controllers/api.js`). No database, no routes, no state. Cluster-safe.

**Verdict:** Compliant.

## 4. Client

| Requirement | Status | Notes |
|-------------|--------|-------|
| **Forum script** | ✅ | `app.require` in an async IIFE (finding 10) |
| **Named module** | ✅ | `cloudron-codehighlighter`, declared in `modules` as the libraries doc describes |
| **Hook into the markdown plugin** | ✅ | Setter on `window.hljs`; the markdown plugin assigns it once in `initHljs()` and checks `if (window.hljs) return`. Works for posts and the composer preview (tested) |
| **Late load** | ✅ | Finding 3 |
| **Line numbers** | ✅ | `tip.js` listens on `document`, because the line-number plugin rebuilds the block HTML |
| **External link icon** | ✅ | The bubble lives on `<body>`, outside `[component="post/content"]`; no icon on `Docs ↗` (tested) |
| **XSS** | ✅ | Bubble text and link are set with `textContent` and `href` from `data/hints.json` |
| **ES version** | ✅ | ES2020 (`eslint-config-nodebb/public`); regex lookbehind needs Safari 16.4 or later |

**Verdict:** Compliant.

## 5. Theming

| Requirement | Status | Notes |
|-------------|--------|-------|
| **Scope** | ✅ | Every rule starts with `.markdown-highlight` or `.cr-doc-tip`. `processHighlight()` in the markdown plugin adds `.markdown-highlight` before highlighting |
| **Skins** | ✅ | Light and dark skins both handled (findings 1, 2). Tested on no skin, Flatly and Darkly |
| **Bootstrap colour mode** | ✅ | `[data-bs-theme="dark"]` still selects the dark palette |
| **Harmony block frame** | ✅ | Harmony adds `.border` and `.shadow-sm` to `.markdown-highlight`; the plugin does not change the frame |
| **ACP highlight theme** | ✅ | Every token colour set (finding 6); precedence note in README (finding 15) |
| **Contrast** | ✅ | WCAG AA for all tokens and line numbers (finding 5) |
| **Bubble** | ✅ | `z-index: 1080` (Bootstrap's `$zindex-tooltip`), `--bs-font-sans-serif`, follows the skin |

**Verdict:** Compliant.

## 6. i18n ([docs](https://docs.nodebb.org/development/i18n/))

| Requirement | Status | Notes |
|-------------|--------|-------|
| **Layout** | ✅ | `languages/en-GB/cloudron-codehighlighter.json` |
| **Fallback** | ✅ | No `defaultLang`; core falls back to `en-GB` (`src/meta/languages.js:113`) |
| **Key parity** | ✅ | `npm test` checks that every rule has a text and every text a rule |
| **Arguments** | ✅ | `hint.sub` uses `%1`; the argument is a token that only matches `[a-z-]` |

**Verdict:** Compliant.

## 7. Static directories, templates, widgets, database

⚪ Not used.

## 8. Style guide, lint, tests, CI ([style guide](https://docs.nodebb.org/development/style-guide/))

- `npm run lint` passes with `eslint-config-nodebb` (finding 11).
- `npm test`: 6 tests on `data/hints.json`, the language file and rule matching.
- `npm run check-links`: 32 rules on 5 docs pages, all anchors found.
- `npm run check`: headless preview check, no page errors.
- CI (`.github/workflows/check.yml`) runs lint, tests and the link check on push, PR and weekly. Actions are pinned by SHA, and both SHAs match their tags.
- `.github/workflows/pages.yml` builds the preview and deploys it to GitHub Pages on pushes to `main`.
- No automated test runs on NodeBB; the end-to-end check above was a one-off.

**Verdict:** Compliant.

---

## Summary

| Area | Result |
|------|--------|
| plugin.json | ✅ Compliant |
| package.json / nbbpm | ✅ Licence added (finding 13) |
| library.js | ✅ Compliant |
| Client | ✅ Findings 3, 4, 7, 10 fixed |
| Theming | ✅ Findings 1, 2, 5, 6, 8, 9 fixed |
| i18n | ✅ Compliant |
| Lint / tests / CI | ✅ Linter added; preview published to GitHub Pages; no Renovate for now (finding 14) |

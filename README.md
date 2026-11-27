# markdown-codeblock-highlither

Code block highlighting for [forum.cloudron.io](https://forum.cloudron.io) in the Cloudron brand colors, with Cloudron-specific tokens in bash and hover hints that link to [docs.cloudron.io](https://docs.cloudron.io).

Draft stage. Preview of the current state: https://claude.ai/artifact/L1JAeVN6C5TnNWsp5RfEfc (private).

## Files

| File | What it is |
|---|---|
| `src/cloudron-hljs.css` | highlight.js theme, light and Harmony dark mode (`[data-bs-theme="dark"]`), plus the hint bubble styles |
| `src/cloudron-bash.js` | bash grammar extension (CommonJS), adds `cloudron-*` token scopes, plus `extendDockerfile` |
| `src/cloudron-links.js` | browser script, `cloudronDocLinks.attach(codeEl)` adds the hover hints to a highlighted `<code>` |
| `preview/render.js` | highlights the sample snippets with highlight.js 11.4.0 into `preview/render.json` |
| `preview/build.js` | writes `preview/preview.html` (light and dark side by side, before/after, all languages) |
| `preview/check.js` | headless Chromium smoke test of the hints, writes screenshots to `preview/` |

## Usage

```sh
npm install
npm run preview
xdg-open preview/preview.html
npm run check
```

`npm run check` needs a Playwright Chromium, `npx playwright-core install chromium` if it is missing.

## Forum facts

Read from the live forum and the plugin source on 2026-11-27:

* Theme `nodebb-theme-harmony`, no skin, dark mode via `data-bs-theme="dark"` on `<html>`.
* Current highlight theme in the ACP: `a11y-light`.
* `nodebb-plugin-markdown` pins `highlight.js` 11.4.0 (`package.json`). `hljs.newInstance()` does not exist in 11.4.
* The ACP theme dropdown lists every top-level `.css` in `highlight.js/styles/` (`loadThemes()` in `index.js`), so `styles/base16/*` is never offered.
* `processHighlight()` in `public/js/markdown.js` adds `.markdown-highlight` to the `<pre>`, then calls `hljs.highlightElement()`. All selectors in the theme start with `.markdown-highlight`.
* Without a default language, hljs auto-detects. Plain English quotes come out as `armasm` or `smali`. Set ACP default language to `plaintext`.
* `dockerfile` and `nginx` are not in the `common` bundle. `env` and `conf` are no hljs languages, the preview aliases them to `ini`.

## Theme

* Cloudron blue `#03a9f4` (from `docs/src/css/custom.css`) marks Cloudron tokens only, the rest stays calm.
* Every token color is at least 4.5:1 on its background in both modes (WCAG AA).
* The theme styles hljs token classes, so it applies to every language. Classes it does not define (`hljs-code`, `hljs-formula`) fall back to the ACP theme. Keep a light theme selected there, or add those classes.

## Cloudron tokens

`src/cloudron-bash.js` adds these scopes (rendered as `hljs-<scope>`). Command words only match at command position (line start, after `|`, `;`, `&`, `(`, `sudo [-u user]`, `gosu user:group`).

| Scope | Matches |
|---|---|
| `cloudron-cli` | `cloudron`, `cloudron-support` |
| `cloudron-sub` | the word after `cloudron` |
| `cloudron-tool` | `gosu`, `docker`, `systemctl`, `mysql`, ... (list in `TOOLS`, from the most used commands in the docs) |
| `cloudron-user` | `cloudron:cloudron` after `gosu` |
| `cloudron-env` | `$CLOUDRON_*`, `${CLOUDRON_*}`, also inside double-quoted strings |
| `cloudron-path` | `/app/data`, `/app/code`, `/home/yellowtent`, `/run/cloudron` |
| `cloudron-flag` | `-x`, `--long` options (stops bash from marking `--help` as the `help` builtin) |
| `cloudron-image` | `cloudron/base:6.0.1@sha256:...` in Dockerfiles |

Dockerfile `RUN` lines use bash as sub-language, so they get the bash tokens too.

## Docs hints

Decision: tokens are never links. Hover or tap shows a bubble with a short description and a separate `Docs ↗` link (new tab). Rejected: linking the first occurrence per block, because a link inside code breaks drag selection.

All anchors were checked on the live docs. URLs need the trailing slash.

| Token | Target |
|---|---|
| `cloudron` | `/packaging/cli/` |
| `exec`, `logs`, `push`, `pull`, `sync`, `env`, `login`, `list` | `/packaging/cli/#execute-a-command` etc. |
| `versions` | `/packaging/versions/` |
| `cloudron-support` | `/troubleshooting/#troubleshooting-tool` |
| `CLOUDRON_<ADDON>_*` | `/packaging/addons/#mysql`, `#postgresql`, `#mongodb`, `#redis`, `#ldap`, `#oidc`, `#sendmail`, `#recvmail` (`MAIL_IMAP*`, `MAIL_POP*`), `#email`, `#turn`, `#scim`, `#docker` |
| other `CLOUDRON_*` | `/packaging/cheat-sheet/#environment-variables` |
| `gosu` | `/packaging/cheat-sheet/#non-root-user` |
| `/app/data`, `/app/code` | `/packaging/cheat-sheet/#filesystem` |
| `cloudron/base` | `/packaging/cheat-sheet/#base-images` |

## Next steps

1. Review the hint wording and placement in the preview.
2. Add a generic hook to `nodebb-plugin-markdown` (upstream `NodeBB/nodebb-plugin-markdown`, so nothing Cloudron-specific goes there, open it as a PR):
   * `public/js/client.js` `initHljs()`: fire a hook with `{ hljs }` after languages are registered, before `window.hljs` is set, so plugins can extend grammars.
   * `public/js/markdown.js` `processHighlight()`: fire a hook with the block after `highlightElement()`.
   * `markExternalLinks()` runs right after highlighting and appends an external-link icon to every `[component="post/content"] a`. Skip anchors with `data-no-external-mark` (set by `cloudron-links.js`) or inside `pre code`.
3. Turn this repo into a NodeBB plugin (`nodebb-plugin-cloudron-highlight` or similar) that ships the CSS as plugin SCSS, registers the extended `bash`/`dockerfile` grammars and the `env`/`conf` aliases on the hook, and calls `cloudronDocLinks.attach()` per block. `src/cloudron-bash.js` is CommonJS for the preview and needs an ESM or AMD wrapper for the client bundle.
4. Test on a local NodeBB with both plugins: topics, composer preview, dark mode, text selection and copy, no external-link icon in code.

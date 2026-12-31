# Development notes

User-facing docs are in `README.md`. This file covers how the plugin works and how to maintain it.

## Files

| File | What it is |
| --- | --- |
| `plugin.json`, `library.js` | NodeBB wiring, `filter:config.get` puts `data/hints.json` into `config.cloudronCodehighlighter` |
| `public/client.js` | forum script, loads the module and passes NodeBB's translator |
| `public/lib/main.js` | registers the grammars on the markdown plugin's hljs instance, wraps `highlightElement` to attach hints |
| `public/lib/grammar.js` | bash grammar extension with the `cloudron-*` scopes, plus `extendDockerfile` |
| `public/lib/tip.js` | rule matching and the hover hint |
| `scss/cloudron-codehighlighter.scss` | theme: light palette, dark palette for the dark Bootswatch skins and `[data-bs-theme="dark"]`, plus the hint bubble. Plain CSS, the preview inlines it unchanged |
| `data/hints.json` | doc URL per token |
| `languages/en-GB/cloudron-codehighlighter.json` | hint texts |
| `test/hints.test.js` | data checks, `npm test` |
| `eslint.config.mjs` | `eslint-config-nodebb`, as in nodebb-plugin-quickstart, `npm run lint` |
| `NODEBB_STANDARDS_AUDIT.md` | review against NodeBB docs, Harmony and nodebb-plugin-markdown |
| `scripts/check-links.js` | live docs anchor check, `npm run check-links` |
| `preview/` | standalone preview and headless smoke test, no NodeBB needed |

## How it hooks into nodebb-plugin-markdown

`nodebb-plugin-markdown` assigns `window.hljs` in `initHljs()` (`public/js/client.js`) and highlights every block with `window.hljs.highlightElement()` (`public/js/markdown.js`). `main.js` puts a setter on `window.hljs`, so it extends the grammars before the first block is highlighted, also in the composer preview, without a change to the markdown plugin. If hljs is already set when the module loads, it extends it, rebuilds the markdown plugin's alias map and re-highlights the existing blocks, including their line numbers.

The markdown plugin decides on line numbers from `getLanguage(name).aliases`, so `env`, `dotenv` and `conf` are added to the `ini` definition instead of `registerAliases()`, which does not update that array.

The hint bubble is a single element on `<body>`, outside `[component="post/content"]`, so `markExternalLinks()` does not add its external-link icon to the `Docs ↗` link. It copies `data-bs-theme` from the nearest ancestor so the preview's per-surface dark mode works too.

`highlight.js` is a dependency only for the language definitions (`bash`, `dockerfile`, `nginx`). Keep it on the same version as `nodebb-plugin-markdown` (11.4.0, `hljs.newInstance()` does not exist there).

## Cloudron tokens

Scopes render as `hljs-<scope>`. Command words only match at command position (line start, after `|`, `;`, `&`, `(`, `sudo [-u user]`, `gosu user:group`).

| Scope | Matches |
| --- | --- |
| `cloudron-cli` | `cloudron`, `cloudron-support` |
| `cloudron-sub` | the word after `cloudron` |
| `cloudron-tool` | `gosu`, `docker`, `systemctl`, `mysql`, ... (`TOOLS` in `grammar.js`, from the most used commands in the docs) |
| `cloudron-user` | `cloudron:cloudron` after `gosu` |
| `cloudron-env` | `$CLOUDRON_*`, `${CLOUDRON_*}`, also inside double-quoted strings |
| `cloudron-path` | `/app/data`, `/app/code`, `/app/pkg`, `/media/<volume>` in apps; `/home/yellowtent`, `/var/backups`, `/var/lib/docker`, `/mnt/volumes`, `/mnt/managedbackups`, `/etc/nginx`, `/etc/unbound`, `/apps.swap`, `/var/log/cloudron-setup.log` on the server. Also inside quotes |
| `cloudron-flag` | `-x`, `--long` options (stops bash from marking `--help` as the `help` builtin) |
| `cloudron-image` | `cloudron/base:6.0.1@sha256:...` in Dockerfiles |

Dockerfile `RUN` lines use bash as sub-language, so they get the bash tokens too.

## Docs hints

Decision: tokens are never links. Hover or tap shows a bubble with a short text and a separate `Docs ↗` link (new tab). Rejected: linking the token, because a link inside code breaks drag selection.

### Changing a link or text

* URL: edit `path` in `data/hints.json`. Paths need the trailing slash.
* Text: edit `hint.<id>` in `languages/en-GB/cloudron-codehighlighter.json`.
* New hint: add a rule and a `hint.<id>` text with the same id.

Rules are checked in order, the first match wins. A rule matches on `scope` plus optional `text` (exact) or `pattern` (regex). For `cloudron-env` both test the name without `$`, `{}` and `CLOUDRON_`, for other scopes the token text. A rule with neither is the catch-all for its scope and goes last. Every path the grammar marks needs a hint: put specific paths before their parent and add a sample to `paths` in `test/hints.test.js`. The server layout comes from `src/paths.js` and `setup/start.sh` in the box repo. The token text is passed to the translation as `%1` (used by `hint.sub`).

`npm test` checks that ids and texts match, scopes exist in the grammar, paths are well-formed and no rule is shadowed. `npm run check-links` fetches every docs page and checks each anchor. CI (`.github/workflows/check.yml`) runs both on every PR and the link check weekly. When a docs anchor disappears, the weekly run opens (or comments on) a "Broken docs links in hints" issue.

The language file uses NodeBB's JSON layout, so a Weblate component can be pointed at `languages/en-GB/*.json` later without code changes.

## Preview

```sh
npm install
npm run dev
```

Live preview on <http://localhost:8086> (`PORT` changes it), rebuilds and reloads on save. `npm run preview` only writes `preview/preview.html`. `.github/workflows/pages.yml` publishes that file to <https://cloudron-io.github.io/nodebb-plugin-cloudron-codehighlighter/> on every push to `main` that changes it or its inputs (repo Settings > Pages > Source: GitHub Actions). `npm run check` runs a headless Chromium smoke test of the hints and writes screenshots to `preview/` (needs `npx playwright-core install chromium`).

## Testing on NodeBB

Throwaway NodeBB with Redis in Docker, plugin mounted from the working tree:

```sh
docker network create cch-test
docker run -d --name cch-redis --network cch-test redis:8-alpine
docker volume create cch-config
docker run --rm --network cch-test -v cch-config:/opt/config -e SETUP=1 \
  -e setup='{"url":"http://127.0.0.1:4599","port":"4567","database":"redis","redis:host":"cch-redis","redis:port":"6379","redis:password":"","redis:database":"0","admin:username":"admin","admin:password":"<password>","admin:password:confirm":"<password>","admin:email":"admin@example.com"}' \
  ghcr.io/nodebb/nodebb:latest
docker run -d --name cch-nodebb --network cch-test -p 127.0.0.1:4599:4567 -v cch-config:/opt/config -v "$PWD":/plugin:ro ghcr.io/nodebb/nodebb:latest
docker exec cch-nodebb sh -c 'cd /usr/src/app && npm install --save /plugin && ./nodebb activate nodebb-plugin-cloudron-codehighlighter --config=/opt/config/config.json && ./nodebb build --config=/opt/config/config.json'
docker restart cch-nodebb
```

Copy the live forum's markdown settings (line numbers for all languages, `all` hljs languages, external link icons), the defaults hide bugs:

```sh
docker exec cch-redis redis-cli HSET settings:markdown \
  highlightLinesLanguageList "$(curl -s https://forum.cloudron.io/api/config | yq -p json '.markdown.highlightLinesLanguageList')" \
  hljsLanguages '["all"]' externalMark on defaultHighlightLanguage plaintext highlight on highlightTheme a11y-light.css
docker restart cch-nodebb
```

highlightjs-line-numbers rebuilds the block HTML after highlighting, so per-span event listeners are lost. `tip.js` listens on `document` for that reason.

`--save` is needed, the container's entrypoint runs `npm install` on start and drops unsaved packages. After a change in `public/` or `scss/`, run the build again and restart. Clean up with `docker rm -f cch-nodebb cch-redis && docker volume rm cch-config && docker network rm cch-test`.

Check: topic view, composer preview, a dark skin (Darkly) and a light one, hint hover, tap and Escape, drag selection and copy, no external-link icon on `Docs ↗`, `dockerfile`/`env`/`conf` blocks.

## Forum facts

Read from the live forum and the plugin source on 2026-11-27, skins and versions again on 2026-12-14:

* Theme `nodebb-theme-harmony`, default skin none (`skin-noskin` on `<body>`), users can pick any Bootswatch skin. The forum never sets `data-bs-theme`: dark mode means a dark skin, `skin-<name>` on `<body>`. The dark skins are the `darkSkins` list in `getSkinSwitcherOptions()` (NodeBB `src/meta/css.js`).
* Harmony `scss/skins.scss` sets `table > :not(caption) > * > * { color: white }` for darkly, superhero, solar and quartz (workaround for thomaspark/bootswatch#1276). Line-numbered blocks are tables, so `.hljs-ln-code` resets the color.
* Current highlight theme in the ACP: `a11y-light`.
* `nodebb-plugin-markdown` 13.3.1 (also in the `ghcr.io/nodebb/nodebb` 4.17.0 image, with Harmony 3.3.17) pins `highlight.js` 11.4.0.
* The ACP theme dropdown lists every top-level `.css` in `highlight.js/styles/`, so `styles/base16/*` is never offered.
* `processHighlight()` adds `.markdown-highlight` to the `<pre>`, then calls `hljs.highlightElement()`. All theme selectors start with `.markdown-highlight`.

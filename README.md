# nodebb-plugin-cloudron-codehighlighter

Code block highlighting for [forum.cloudron.io](https://forum.cloudron.io) in the Cloudron brand colors, with Cloudron-specific tokens in bash and Dockerfile, and hover hints that link to [docs.cloudron.io](https://docs.cloudron.io).

Requires NodeBB 4.12+ with `nodebb-plugin-markdown` (highlighting enabled). NodeBB 3 and older are not supported.

## Install

The plugin is not on npm. Install it from GitHub in the NodeBB directory:

```sh
npm install cloudron-io/nodebb-plugin-cloudron-codehighlighter
./nodebb activate nodebb-plugin-cloudron-codehighlighter
./nodebb build
```

Then restart NodeBB. To pin a release, append a tag: `cloudron-io/nodebb-plugin-cloudron-codehighlighter#v0.1.0`.

## Settings

In ACP > Plugins > Markdown:

* Default highlight language: `plaintext`. Without it, highlight.js guesses a language, and plain English quotes come out as `armasm` or `smali`.
* Highlight theme: keep `a11y-light`. This plugin sets every token color, but some themes (for example `github`, `nord`) style a few nested tokens with selectors of the same weight, and those can win.

## What it does

* A highlight.js theme in Cloudron colors for every language. Light skins get the light palette; the dark skins (Cyborg, Darkly, Quartz, Slate, Solar, Superhero, Vapor) and `data-bs-theme="dark"` get the dark one. Cloudron blue only marks Cloudron things. Every token color and the line numbers meet WCAG AA (4.5:1) in both palettes.
* In bash and Dockerfile blocks, marks the `cloudron` CLI and its subcommands, `cloudron-support`, `$CLOUDRON_*` variables, app paths such as `/app/data`, server paths such as `/home/yellowtent/appsdata`, `/var/backups` and `/mnt/volumes`, `gosu cloudron:cloudron`, common server tools and `cloudron/base` images.
* Hovering or tapping a marked token shows a short explanation and a `Docs ↗` link to the matching docs.cloudron.io section. The code itself has no links, so selecting and copying code works as before.
* Adds `dockerfile` and `nginx` highlighting, and `env`, `dotenv` and `conf` code fences (highlighted as ini).

## Reporting a wrong hint

Open an issue with the token and the link it shows in the [issue tracker](https://github.com/cloudron-io/nodebb-plugin-cloudron-codehighlighter/issues).

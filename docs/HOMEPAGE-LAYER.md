# The homepage layer

`slop.game/` is the company homepage. Its source is `next/` (plain HTML, CSS and JavaScript, no build step).
Everything else on the site is the web app built by Vite from `src/`.

## How the two fit together

`npm run build` ends with `node tools/layer-homepage.mjs`, which runs after the app build and:

1. copies the homepage's folders (`css`, `js`, `vendor`, `worlds`, `assets`, `media`, `icons`, `og`) into `dist/`,
   and stops the build if any of those files would replace a different file from the app build;
2. checks that every file the homepage names exists in `dist/`;
3. writes the app's own root shell to `dist/home/index.html`;
4. writes the homepage to `dist/index.html`, with a small script first in `<head>` that sends app visits on.

Nothing else from `next/` is published (`seo/`, `serve.mjs`, `robots.txt`, `site.webmanifest` stay in the repository only).

## Visits to "/" that belong to the app

The app used to live at `/`, so these still arrive there and are forwarded before anything is drawn:

| Arrives as | Sent to | Why |
| --- | --- | --- |
| `/#/<route>` | `/play/#/<route>` | Old share links, and `404.html` + `route.js`, which relay unknown paths this way |
| `/#access_token=…`, `/?code=…` | `/play/` with the same query and hash | Sign-in and sign-up returns (`redirectTo` is the site root) |
| `/?game=<slug>` | `/play/#/home?game=<slug>` | Old game links |
| `/` in an installed copy of the app | `/home/` | The manifest's start page is `/` |

The service worker (`public/sw.js`, cache `slop-shell-v3`) keeps `/home/` as the offline shell and leaves the
homepage's own folders to the browser.

## Checking a build

Serve `dist/` with a server that answers unknown paths with `404.html` (GitHub Pages does) and open:
`/`, `/play/`, `/home/`, `/#/home?game=<slug>`, `/?game=<slug>`, `/?code=x`, an unknown path, a game page,
`/embed/<slug>/`, `/privacy/`. The first shows the homepage; all the others show the app or the legal page.

## Undoing it

Revert the commit that added this file and push `main`. The next deploy puts the app back at `/`.

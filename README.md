# kefyusuf.github.io

Source of [kefyusuf.github.io](https://kefyusuf.github.io), a portfolio of backend case studies built with [VitePress](https://vitepress.dev).

## Run it locally

You need Node.js 22.

```sh
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site into `.vitepress/dist` and fails on dead Markdown links |
| `npm run check` | Checks the build: titles, descriptions, share metadata, headings, links, anchors, images and sitemap |
| `npm run check:links` | Also requests external links. A 404 or 410 fails; other errors only give a warning |
| `npm run preview` | Serves the build locally |

Keep the development server on localhost; do not start it with `--host`. VitePress 1.6.4 needs a Vite version with known problems in its development server. The published site is static and does not run it.

## Add or change a page

1. Give every page a `description` in its front matter. It is used for search results and link previews, and it must be unique. Quote it if it contains a colon followed by a space.
2. Add new pages to the sidebar in `.vitepress/config.mts`.
3. Check claims against the source repository. In a case study, update the "Last reviewed" line with the date and commit.
4. Blog posts are dated. Leave the text as it was and add a note when something has changed since.
5. The share image is `public/og.png`, a 1200 × 630 export of `public/og.svg`. Export it again after a change.

Before you open a pull request, run `npm run build`, `npm run check` and `npm run check:links`. Then open the changed pages with `npm run preview` and check that:

- the text is readable at phone width and nothing scrolls sideways;
- the menu, the theme switch and the links work with the keyboard, and the focus is visible;
- both themes look right.

## Publish and roll back

Pull requests run the `check` workflow, which cannot publish. A push to `main` runs the `deploy` workflow, which builds, checks and publishes the site.

To roll back, revert the pull request on GitHub and merge the revert. The site is then published again without the change.

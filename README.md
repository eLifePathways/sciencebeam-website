# sciencebeam-website

The ScienceBeam site: a static [Astro](https://astro.build/) build with no
adapter, so `make build` emits a `dist/` that any web server can serve.

## Running it

Node and pnpm are pinned in `mise.toml`; with [mise](https://mise.jdx.dev/)
installed, `mise install` provides both.

```sh
make dev
```

`make build` writes `dist/`, `make preview` serves what was built, and
`make clean` removes `dist/` and the Astro cache. Each target installs the
dependencies first if `pnpm-lock.yaml` has changed.

## Checks

- `make check` formats with Prettier and lints the CSS with stylelint
  (`make lint-fix` fixes what stylelint can).
- `make vrt-test` builds the site, serves it, and runs the Playwright tests in
  Docker: a full-page screenshot of each page at 320, 480, 640, 800 and 1280
  pixels wide, compared with the baselines in `visual-regression/snapshots/`,
  and an [axe](https://github.com/dequelabs/axe-core) check against WCAG 2.2
  AA. `make vrt-reference` updates the baselines after an intended change, and
  `make vrt-report` reopens the last report.

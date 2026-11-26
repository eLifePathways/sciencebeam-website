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

The demo sends files to the parser API at `/api` on the site's own host. The
dev server forwards `/api` to a parser at `http://localhost:8080/api`; set
`PARSER_BASE_URL` to use another. A build for a parser on another host sets
`PUBLIC_PARSER_URL`, and that parser has to allow the site's origin
(`cors.allowed_origins`).

## Examples

The demo's example files show results converted ahead of time, so they work
without a parser. `src/data/examples.json` lists them: the PDF each was made
from and who to credit for it. `make examples` sends each PDF (from
`.temp/public-preprint-samples` by default, `EXAMPLES_PDF_DIR` to change) to
the parser at `PARSER_BASE_URL`, writes the archives to `public/examples/`, and
records the parser profile in `src/data/example-results.json`. The archives
are not byte-for-byte reproducible, so only regenerate them when the result
should change.

## Checks

- `make check` formats with Prettier and lints the CSS with stylelint
  (`make lint-fix` fixes what stylelint can).
- `make vrt-test` builds the site, serves it, and runs the Playwright tests in
  Docker: a full-page screenshot of each page at 320, 480, 640, 800 and 1280
  pixels wide, compared with the baselines in `visual-regression/snapshots/`,
  and an [axe](https://github.com/dequelabs/axe-core) check against WCAG 2.2
  AA. The axe checks run again in dark mode at 1280, with screenshots only of
  the pages and states listed in `visual-regression/tests/screenshots.ts`,
  where dark mode's own colours show. `make vrt-reference` updates the baselines after an intended change, and
  `make vrt-report` reopens the last report.

GitHub Actions runs these on every pull request and push to `main`
(`.github/workflows/ci.yml`): `make prettier-check`, `make lint`,
`make tokens-check` and `make build`, then `make vrt-test-no-report`. When the
screenshots or axe fail, the report and the differing screenshots are kept as
the run's `visual-regression` artifact.

## Image

`make image` builds the site into an nginx image (`nginx/default.conf`), as
the cluster runs it, and `make image-run` serves it on <http://localhost:8000/>.
The site calls the parser at `/api` on its own host unless the build is given
`--build-arg PUBLIC_PARSER_URL=...`. CI pushes it to
`ghcr.io/elifepathways/sciencebeam-website_unstable` on pushes to `main`.

## Design tokens

The colours, type and spacing are [DTCG](https://www.designtokens.org/) design
tokens in `tokens/`. `make tokens` generates `src/styles/tokens.css` from them;
the generated file is committed, and `make tokens-check` fails if it is out of
date. Components use the semantic tokens, not the primitives.

The global CSS follows the Pathways layers, imported in order by
`src/styles/main.css`: `reset`, `tokens`, `typography`, `composition` and
`blocks`. Component styles live in each component's `<style>` block.

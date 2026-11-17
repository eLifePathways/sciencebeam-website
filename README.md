# sciencebeam-website

The ScienceBeam site: a static [Astro](https://astro.build/) build with no
adapter, so `make build` emits a `dist/` that any web server can serve.

## Running it

```sh
make install
make dev
```

`make build` writes `dist/`, `make preview` serves what was built, and
`make clean` removes `dist/` and the Astro cache.

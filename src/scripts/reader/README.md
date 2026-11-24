# Reader

Copied from the ScienceBeam parser's own UI, so the demo reads its output the
same way:

- source: `sciencebeam_parser/service/static/` in
  [sciencebeam-parser](https://github.com/elifesciences/sciencebeam-parser)
- commit: `f0e48f4`
- files: `xml-nodes.js`, `jats-to-html.js`, `article-view.js`,
  `read-zip.js`, `svg-view-box.js`

The parser repository tests them (`tests/service/static/`). Changes made here
are listed below, so they can be taken back or redone on a newer copy.

## Changes

Both in `article-view.js`, and worth offering back to the parser:

- `renderArticleViewModel` takes a `headingLevel` option, the level of the
  article's title, so an article under a page's own heading starts at `<h2>`.
- A figure's image takes the figure's label (as "Figure 1" or "Table 1" when
  the label is only a number) or title as its alt text, instead of its file
  name, which is already shown beside it.

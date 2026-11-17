interface ImportMetaEnv {
  /** Where the parser API is, e.g. https://example.org/api. Defaults to /api. */
  readonly PUBLIC_PARSER_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

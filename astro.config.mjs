// @ts-check
import { defineConfig } from 'astro/config';

const parserBaseUrl =
  process.env.PARSER_BASE_URL ?? 'http://localhost:8080/api';

export default defineConfig({
  base: '/',
  devToolbar: { enabled: false },
  vite: {
    server: {
      // The visual regression tests reach the dev server from Docker.
      allowedHosts: ['host.docker.internal'],
      // The site calls the parser at /api on its own host, as it will be
      // deployed, so the browser makes no cross-origin request.
      proxy: {
        '/api': {
          target: parserBaseUrl,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  },
});

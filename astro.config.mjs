// @ts-check
import { defineConfig } from 'astro/config';

// A static build with no adapter: the output is a `dist/` anyone can serve.
export default defineConfig({
  base: '/',
  devToolbar: { enabled: false },
  vite: {
    server: {
      // The visual regression tests reach the dev server from Docker.
      allowedHosts: ['host.docker.internal'],
    },
  },
});

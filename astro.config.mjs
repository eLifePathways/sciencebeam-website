// @ts-check
import { defineConfig } from 'astro/config';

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

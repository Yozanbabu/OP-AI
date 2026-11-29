import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* Pretty URLs. Your backend serves login.html for both /login and /signup (the page
   opens on the right tab based on the path), so the dev and preview servers do too. */
function pageRewrites() {
  const rewrite = (req, _res, next) => {
    const [path, query] = (req.url || '').split('?');
    if (/^\/(login|signup)\/?$/.test(path)) {
      req.url = '/login.html' + (query ? `?${query}` : '');
    }
    next();
  };
  return {
    name: 'opai-page-rewrites',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig({
  plugins: [react(), pageRewrites()],
  build: {
    rollupOptions: {
      /* One entry per page. Add the next converted page here. */
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        login: fileURLToPath(new URL('./login.html', import.meta.url)),
      },
    },
  },
});

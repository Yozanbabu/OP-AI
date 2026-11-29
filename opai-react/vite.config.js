import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* Single-page app: one index.html, every page is a .jsx component (see src/main.jsx ROUTES).
   Vite's dev server already serves index.html for /login, /signup, /menu, etc. */
export default defineConfig({
  plugins: [react()],
});

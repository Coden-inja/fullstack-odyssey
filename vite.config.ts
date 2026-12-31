import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Link previews need full addresses. Set SITE_URL when building for another domain.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'SITE_URL');
  const site = (env.SITE_URL || 'https://todjod.vercel.app').replace(/\/$/, '');
  return {
    plugins: [react(), { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', site) }]
  };
});

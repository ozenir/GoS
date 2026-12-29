import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/** Endereços relativos: a Central vive em /admin/. Nada embutido na página, para a política de conteúdo não precisar de exceção. */
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)), base: './',
  oxc: { jsx: { runtime: 'automatic' } },
  build: { outDir: 'dist', emptyOutDir: true, assetsDir: 'assets', assetsInlineLimit: 0, modulePreload: { polyfill: false }, target: 'es2022' },
});

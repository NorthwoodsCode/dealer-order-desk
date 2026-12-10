import { defineConfig } from 'vite';
export default defineConfig({
  root: 'src/dealer-order-desk-web', base: '/dealer-order-desk/',
  build: { outDir: '../../artifacts/pages', emptyOutDir: true, sourcemap: false },
});

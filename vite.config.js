import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  // Relative base so the app works at https://<user>.github.io/<repo>/
  base: './',
  plugins: [svelte()],
  server: { port: 5173, strictPort: true },
});

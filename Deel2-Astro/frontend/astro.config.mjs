import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/astro-build',
  site: 'https://dulischewski.com/astro-build',
  vite: {
    plugins: [tailwindcss()],
  },
});
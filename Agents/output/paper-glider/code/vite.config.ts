/// <reference types="vitest" />
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
  },
  preview: {
    port: 5173,
  },
  test: {
    globals: true,
    environment: 'node',
  },
});
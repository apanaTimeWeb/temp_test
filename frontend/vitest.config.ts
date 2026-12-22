import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: [
      'src/app/frontend_public_auth/**/*.{test,spec}.{ts,tsx}',
      'src/app/frontend_manager/**/*.{test,spec}.{ts,tsx}',
      'src/app/frontend_admin/**/*.{test,spec}.{ts,tsx}',
      'src/app/frontend_superadmin/**/*.{test,spec}.{ts,tsx}',
      'src/components/**/*.{test,spec}.{ts,tsx}',
      'src/lib/**/*.{test,spec}.{ts,tsx}',
    ],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});

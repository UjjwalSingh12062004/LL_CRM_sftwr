import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite configuration for Laundry Legend
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
  },
});

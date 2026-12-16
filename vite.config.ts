// Developed in JetBrains WebStorm with Junie AI assistance (.idea/ & .junie/ tracked for hackathon verification)
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});

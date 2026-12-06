import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
    hmr: false
  },
  optimizeDeps: {
    include: ['three', '@supabase/supabase-js']
  }
});

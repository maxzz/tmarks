import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { vendorCodeSplitting } from './scripts/vendor-chunks.ts';

// https://vite.dev/config/
export default defineConfig({
    base: "",
    server: {
        port: 3000,
    },
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, './src'),
        },
    },
    build: {
        rolldownOptions: {
            output: {
                codeSplitting: vendorCodeSplitting,
            },
        },
    },
});

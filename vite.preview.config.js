// PREVIEW ONLY (AI Studio / plain Vite). The real project uses vite.config.js
// with laravel-vite-plugin. This config aliases @inertiajs/react to the mock
// in preview/ and @ to resources/js, exactly as the real app resolves @.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
export default defineConfig({
    plugins: [react()],
    resolve: { alias: [
        { find: '@inertiajs/react', replacement: path.resolve(__dirname, 'preview/mock-inertia.jsx') },
        { find: /^@\/(.*)$/, replacement: path.resolve(__dirname, 'resources/js/$1') },
    ] },
});

import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The tests run in Node, where the Workers runtime is this small stand-in.
export default defineConfig({ resolve: { alias: { 'cloudflare:workers': fileURLToPath(new URL('./test/workers.js', import.meta.url)) } } });

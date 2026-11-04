import { build } from 'esbuild';
// Bundle the mixed CJS/ESM sanitizer dependencies for Vercel's require shim.
await build({entryPoints:['server/sanitizer-entry.js'],bundle:true,platform:'node',format:'esm',outfile:'server/vendor/sanitize-html.js',banner:{js:"import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"},legalComments:'inline'});

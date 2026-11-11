import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const root = path.resolve(import.meta.dirname, '..');
const integration = path.join(root, 'slideai', 'integration');
const source = path.join(root, 'slideai', 'src');
const output = path.join(root, 'assets', 'slideai');
const require = createRequire(import.meta.url);
const config = require('tailwindcss/loadConfig')(path.join(root, 'slideai', 'tailwind.config.ts'));
config.content = [source.replaceAll('\\', '/') + '/**/*.{ts,tsx}', integration.replaceAll('\\', '/') + '/**/*.{ts,tsx}'];
const tsconfig = path.join(root, 'slideai', 'tsconfig.json');

await fs.mkdir(output, {recursive: true});
await Promise.all([
  build({
    entryPoints: [path.join(integration, 'app.tsx')], tsconfig, bundle: true, jsx: 'automatic',
    platform: 'browser', format: 'esm', minify: true, target: 'es2022',
    outfile: path.join(output, 'app.js'),
    alias: {'next/navigation': path.join(integration, 'navigation.tsx'), 'next/link': path.join(integration, 'link.tsx')},
    define: {'process.env.NODE_ENV': '"production"'},
    legalComments: 'inline'
  }),
  build({
    entryPoints: [path.join(integration, 'server.ts')], tsconfig, bundle: true, platform: 'node',
    format: 'esm', target: 'node24', outfile: path.join(root, 'server', 'vendor', 'slideai.js'),
    alias: {'next/server': path.join(integration, 'response.ts'), '@/lib/prisma': path.join(integration, 'storage.ts')},
    external: ['sharp', 'puppeteer-core', 'pptxgenjs', 'pdf-lib'],
    banner: {js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"},
    plugins: [{name: 'ashyqlab-server', setup(build) {
      build.onResolve({filter: /^\.\.\/\.\.\/server\/(db|works|local-admin)\.js$/}, args => ({
        path: '../' + path.basename(args.path), external: true
      }));
    }}]
  }),
  (async () => {
    const from = path.join(source, 'app', 'globals.css');
    const css = await fs.readFile(from, 'utf8');
    const result = await postcss([tailwindcss(config), autoprefixer]).process(css, {from});
    await fs.writeFile(path.join(output, 'app.css'), result.css);
  })()
]);
console.log('SlideAI frontend and server built.');

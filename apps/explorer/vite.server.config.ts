// The same server runs as TypeScript in the checkout and as ESM in the
// installed package. Keep the Library external so CLI and worker share
// its actual files, including the source identity used by saved evidence.
// The worker also names single modules of it.
import { defineConfig } from 'vite';
import { licenceNotices } from './build/notices.ts';

export default defineConfig({
  plugins: [licenceNotices],
  ssr: { noExternal: true, external: ['@forma/library'] },
  build: {
    ssr: true,
    target: 'node24',
    minify: 'oxc',
    outDir: 'dist/server',
    emptyOutDir: true,
    rolldownOptions: {
      external: /^(?:\.\.\/)+library\/src\//,
      input: { cli: 'src/server/cli.ts', 'reading-worker': 'src/server/reading-worker.ts' },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name]-[hash].js',
        paths: { '@forma/library': '../../../../library/src/index.mjs' },
      },
    },
  },
});

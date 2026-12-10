import { readFile, writeFile } from 'node:fs/promises';

import { build } from 'vite';
import { getManifest } from 'workbox-build';

// Same base as vite.config.ts: /front-2/ in prod, /front-2-test/ in test.
const envSuffix = process.env.VITE_ENV_SUFFIX ?? '';
if (!['', '-test'].includes(envSuffix))
  throw new Error('VITE_ENV_SUFFIX debe estar vacío o ser -test.');
const base = `/front-2${envSuffix}/`;

// public/ is copied as is: point the manifest at this build's base.
if (envSuffix) {
  const manifest = 'dist/manifest.webmanifest';
  await writeFile(
    manifest,
    (await readFile(manifest, 'utf8')).replaceAll('/front-2/', base),
  );
}

const { manifestEntries, warnings } = await getManifest({
  globDirectory: 'dist',
  globPatterns: ['assets/*.{js,css}', 'icons/*.svg', 'offline.html'],
  modifyURLPrefix: { '': base },
});
if (warnings.length) throw new Error(warnings.join('\n'));

await build({
  configFile: false,
  publicDir: false,
  define: {
    __PRECACHE__: JSON.stringify(manifestEntries),
    __BASE__: JSON.stringify(base),
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    emptyOutDir: false,
    lib: {
      entry: 'scripts/worker.js',
      formats: ['iife'],
      name: 'TDInventoryWorker',
      fileName: () => 'sw.js',
    },
  },
});

import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const fullPath = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(fullPath) : Promise.resolve([fullPath]);
    }),
  );
  return nested.flat();
}

// Writes dist/sw.js with the exact list of built files, using only relative
// URLs so the offline cache works from a GitHub Pages subfolder or a domain root.
function serviceWorker(): Plugin {
  let outDir = '';
  return {
    name: 'forma-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const template = await readFile(
        path.join(projectRoot, 'src/service-worker.js'),
        'utf8',
      );
      const files = (await listFiles(outDir))
        .map((fullPath) => path.relative(outDir, fullPath).split(path.sep).join('/'))
        .filter((file) => file !== 'sw.js' && !file.endsWith('.map'))
        .sort();

      const hash = createHash('sha256');
      for (const file of files) {
        hash.update(file);
        hash.update(await readFile(path.join(outDir, file)));
      }
      const version = hash.digest('hex').slice(0, 12);
      const precache = files.map((file) => `./${file}`);

      const worker = template
        .replace('__FORMA_SW_VERSION__', version)
        .replace('__FORMA_PRECACHE__', JSON.stringify(precache, null, 2));
      await writeFile(path.join(outDir, 'sw.js'), worker);
    },
  };
}

// Relative base keeps built asset, icon, manifest and service worker URLs
// working from a subfolder such as a GitHub Pages project site as well as
// from a root domain.
export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
  },
});

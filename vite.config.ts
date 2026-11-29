/// <reference types="vitest/config" />
import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * `virtual:asset-list`: the list of design files in public/assets at build/dev time.
 * The asset manifest uses it to decide between a real file and a placeholder, so
 * dropping a correctly named file into public/assets is enough to make it appear.
 */
function assetList(): Plugin {
  const id = 'virtual:asset-list';
  const rid = '\0' + id;
  const dir = resolve('public/assets');
  const scan = (d: string): string[] =>
    readdirSync(d).flatMap((f) => {
      const p = join(d, f);
      if (statSync(p).isDirectory()) return scan(p);
      if (f.startsWith('.') || f.includes('@master')) return [];
      return [relative(dir, p).split('\\').join('/')];
    });
  return {
    name: 'asset-list',
    resolveId: (i) => (i === id ? rid : undefined),
    load: (i) => (i === rid ? `export default ${JSON.stringify(scan(dir))};` : undefined),
    configureServer(server) {
      server.watcher.add(dir);
      const onChange = (f: string) => {
        if (!resolve(f).startsWith(dir)) return;
        const graph = server.environments?.client?.moduleGraph ?? server.moduleGraph;
        const mod = graph.getModuleById(rid);
        if (mod) graph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

// GitHub Pages serves the site from /penguins/
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/penguins/' : '/',
  plugins: [react(), assetList()],
  worker: { format: 'es' },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});

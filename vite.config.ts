import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const STATIC_DIRS = ['art', 'portraits', 'pets', 'assets', 'data', 'guias', 'updates'];
const STATIC_SUBDIRS = ['molduras/arquivos'];
const STATIC_FILES = ['wiki-legacy.html'];

function copyDirRecursive(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function preserveLegacyStaticPlugin(): Plugin {
  return {
    name: 'preserve-legacy-static',
    closeBundle() {
      const rootDir = process.cwd();
      const outDir = path.join(rootDir, 'dist');
      for (const dir of STATIC_DIRS) {
        copyDirRecursive(path.join(rootDir, dir), path.join(outDir, dir));
      }
      for (const sub of STATIC_SUBDIRS) {
        copyDirRecursive(path.join(rootDir, sub), path.join(outDir, sub));
      }
      for (const file of STATIC_FILES) {
        const src = path.join(rootDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(outDir, file));
        }
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), preserveLegacyStaticPlugin()],
  server: {
    port: 5173
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});

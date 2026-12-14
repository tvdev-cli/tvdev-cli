import { build } from 'esbuild';
import { chmodSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const outfile = `${rootDir}dist/cli.mjs`;

await build({
  absWorkingDir: rootDir,
  entryPoints: ['src/index.js'],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  loader: { '.js': 'jsx' },
  alias: { 'react-devtools-core': './scripts/devtools-stub.js' },
  define: { 'process.env.TVDEV_VERSION': JSON.stringify(packageJson.version) },
  banner: {
    js: "#!/usr/bin/env node\nimport{createRequire}from'module';const require=createRequire(import.meta.url);",
  },
  logLevel: 'warning',
});

chmodSync(outfile, 0o755);

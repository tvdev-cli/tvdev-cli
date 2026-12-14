import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { evaluateNodeVersion, parseNodeMajor, MINIMUM_NODE_MAJOR } from '../src/runtime/nodeVersion.js';

const nvmrcPath = fileURLToPath(new URL('../.nvmrc', import.meta.url));
const pinnedMajor = parseNodeMajor(readFileSync(nvmrcPath, 'utf8'));
const current = process.versions.node;
const { major, supported } = evaluateNodeVersion(current, MINIMUM_NODE_MAJOR);

if (!supported) {
  process.stderr.write(
    `\n  [tvdev] Node.js ${current} cannot build or test this project (minimum: ${MINIMUM_NODE_MAJOR}).\n` +
      `  Run "nvm use" in the repository root to switch to Node ${pinnedMajor} from .nvmrc.\n\n`,
  );
  process.exit(1);
}

if (pinnedMajor !== null && major !== pinnedMajor) {
  process.stderr.write(
    `  [tvdev] Using Node.js ${current}; the project pins Node ${pinnedMajor} in .nvmrc ("nvm use" to match).\n`,
  );
}

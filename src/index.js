import React from 'react';
import { render } from 'ink';
import App from './App.js';
import { evaluateNodeVersion, MINIMUM_NODE_MAJOR } from './runtime/nodeVersion.js';

const nodeVersion = evaluateNodeVersion(process.versions.node);
if (!nodeVersion.supported) {
  process.stderr.write(
    `\n  [tvdev] Node.js ${process.versions.node} is not supported. Upgrade to Node ${MINIMUM_NODE_MAJOR} LTS or newer.\n\n`,
  );
  process.exit(1);
}
if (!nodeVersion.isLts) {
  process.stderr.write(
    `\n  [tvdev] Warning: Node.js ${process.versions.node} is an odd (non-LTS) release. Some platform tools may be unstable. Recommended: Node 20, 22 or 24 LTS.\n\n`,
  );
}

render(<App />, { exitOnCtrlC: false });

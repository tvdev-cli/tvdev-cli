import React from 'react';
import { render } from 'ink';
import App from './App.js';
import { evaluateNodeVersion, MINIMUM_NODE_MAJOR } from './runtime/nodeVersion.js';
import { parseCliArgs, USAGE } from './cli/args.js';
import { createHeadlessStdin } from './cli/headless.js';
import packageJson from '../package.json' with { type: 'json' };

const HEADLESS_SETTLE_MS = 200;

const nodeVersion = evaluateNodeVersion(process.versions.node);
if (!nodeVersion.supported) {
  process.stderr.write(
    `\n  [tvdev] Node.js ${process.versions.node} is not supported. Upgrade to Node ${MINIMUM_NODE_MAJOR} LTS or newer.\n\n`,
  );
  process.exit(1);
}

const cli = parseCliArgs(process.argv.slice(2));

if (cli.mode === 'help') {
  process.stdout.write(USAGE);
  process.exit(0);
}

if (cli.mode === 'version') {
  process.stdout.write(`${packageJson.version}\n`);
  process.exit(0);
}

if (cli.mode === 'invalid') {
  process.stderr.write(`[tvdev] Unknown argument: ${cli.argument}\n\n${USAGE}`);
  process.exit(2);
}

if (cli.mode === 'headless') {
  const instance = render(<App />, { stdin: createHeadlessStdin(), exitOnCtrlC: false, patchConsole: false });
  setTimeout(() => instance.unmount(), HEADLESS_SETTLE_MS);
  instance.waitUntilExit().then(() => process.exit(0));
} else if (!process.stdin.isTTY) {
  process.stderr.write(
    '[tvdev] An interactive terminal (TTY) is required. Run tvdev directly in a terminal, or use --headless or --help.\n',
  );
  process.exit(1);
} else {
  if (!nodeVersion.isLts) {
    process.stderr.write(
      `\n  [tvdev] Warning: Node.js ${process.versions.node} is an odd (non-LTS) release. Some platform tools may be unstable. Recommended: Node 20, 22 or 24 LTS.\n\n`,
    );
  }
  render(<App />, { exitOnCtrlC: false });
}

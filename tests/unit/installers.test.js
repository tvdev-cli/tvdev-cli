import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const INSTALL_SH = resolve('install.sh');
const INSTALL_PS1 = resolve('install.ps1');

const VERSION_CASES = [
  { installed: '1.0.3', latest: '2.0.0', upToDate: false },
  { installed: '2.0.0', latest: '2.0.0', upToDate: true },
  { installed: '2.0.1', latest: '2.0.0', upToDate: true },
  { installed: '1.9.9', latest: '1.10.0', upToDate: false },
  { installed: '2.0.0-beta.1', latest: '2.0.0', upToDate: false },
  { installed: 'v2.0.0-beta.1', latest: '2.0.0', upToDate: false },
  { installed: '2.0.0', latest: '2.0.0-beta.1', upToDate: true },
  { installed: '2.0.0-beta.1', latest: '2.0.0-beta.1', upToDate: true },
  { installed: '2.0.0-beta.1', latest: '2.0.0-beta.2', upToDate: false },
  { installed: '2.0.0-beta.2', latest: '2.0.0-beta.10', upToDate: false },
  { installed: '2.0.0-beta.10', latest: '2.0.0-beta.2', upToDate: true },
  { installed: '2.0.0-alpha.1', latest: '2.0.0-beta.1', upToDate: false },
  { installed: '2.0.0-beta', latest: '2.0.0-beta.1', upToDate: false },
  { installed: '2.0.0-1', latest: '2.0.0-alpha', upToDate: false },
  { installed: '2.0.0+build.5', latest: '2.0.0', upToDate: true },
  { installed: '2.0.0-beta.1', latest: '1.0.3', upToDate: true },
];

const hasPwsh = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit 0']).status === 0;

function extractShellFunctions(names) {
  const source = readFileSync(INSTALL_SH, 'utf8');
  return names
    .map(name => source.match(new RegExp(`^${name}\\(\\) \\{\\n[\\s\\S]*?\\n\\}`, 'm'))?.[0] ?? '')
    .join('\n');
}

describe.skipIf(process.platform === 'win32')('install.sh version comparison', () => {
  const functions = extractShellFunctions(['prerelease_gte', 'semver_gte']);

  it.each(VERSION_CASES)('installed $installed against $latest', ({ installed, latest, upToDate }) => {
    const script = `set -euo pipefail\n${functions}\nif semver_gte "$1" "$2"; then echo yes; else echo no; fi`;
    const output = execFileSync('bash', ['-c', script, 'bash', installed, latest], { encoding: 'utf8' });

    expect(output.trim()).toBe(upToDate ? 'yes' : 'no');
  });
});

describe.skipIf(!hasPwsh && !process.env.CI)('install.ps1 version comparison', () => {
  let results = [];

  beforeAll(() => {
    const script = `
$ast = [System.Management.Automation.Language.Parser]::ParseFile($env:INSTALLER, [ref]$null, [ref]$null)
$definition = $ast.Find({ param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Compare-Semver' }, $true)
Invoke-Expression $definition.Extent.Text
foreach ($case in ($env:CASES | ConvertFrom-Json)) { [bool](Compare-Semver $case.installed $case.latest) }
`;
    const output = execFileSync('pwsh', ['-NoProfile', '-Command', script], {
      encoding: 'utf8',
      env: { ...process.env, INSTALLER: INSTALL_PS1, CASES: JSON.stringify(VERSION_CASES) },
    });
    results = output.trim().split(/\r?\n/);
  }, 60_000);

  it.each(VERSION_CASES.map((versionCase, index) => ({ ...versionCase, index })))(
    'installed $installed against $latest',
    ({ index, upToDate }) => {
      expect(results[index]).toBe(upToDate ? 'True' : 'False');
    },
  );
});

describe.skipIf(process.platform === 'win32')('install.sh upgrade run', () => {
  const releasedBinary = '#!/usr/bin/env node\nconsole.log("released");\n';
  const installedBinary = '#!/usr/bin/env node\nconsole.log("installed");\n';
  let sandbox;
  let installDir;

  function writeExecutable(path, content) {
    writeFileSync(path, content);
    chmodSync(path, 0o755);
  }

  function runInstaller(installedVersion, latestVersion) {
    writeExecutable(join(installDir, 'tvdev'), installedBinary);
    writeFileSync(join(installDir, '.tvdev-version'), `${installedVersion}\n`);

    execFileSync('bash', [INSTALL_SH], {
      encoding: 'utf8',
      env: {
        HOME: sandbox,
        SHELL: '/bin/bash',
        FIXTURES: sandbox,
        LATEST_TAG: `v${latestVersion}`,
        PATH: [join(sandbox, 'stubs'), installDir, dirname(process.execPath), '/usr/bin', '/bin'].join(delimiter),
      },
    });

    return {
      version: readFileSync(join(installDir, '.tvdev-version'), 'utf8').trim(),
      binary: readFileSync(join(installDir, 'tvdev'), 'utf8'),
    };
  }

  beforeEach(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'tvdev-installer-'));
    installDir = join(sandbox, '.local', 'bin');
    mkdirSync(installDir, { recursive: true });
    mkdirSync(join(sandbox, 'stubs'));

    writeFileSync(join(sandbox, 'cli.mjs'), releasedBinary);
    writeFileSync(
      join(sandbox, 'cli.mjs.sha256'),
      `${createHash('sha256').update(releasedBinary).digest('hex')}  cli.mjs\n`,
    );

    for (const tool of ['ares-setup-device', 'sdb', 'adb', 'inputd-cli']) {
      writeExecutable(join(sandbox, 'stubs', tool), '#!/bin/sh\nexit 0\n');
    }
    writeExecutable(
      join(sandbox, 'stubs', 'curl'),
      `#!/usr/bin/env bash
out=""
url=""
while [ $# -gt 0 ]; do
  case "$1" in
    --output) out=$2; shift ;;
    -H) shift ;;
    http*) url=$1 ;;
  esac
  shift
done
case "$url" in
  */releases/latest) echo "  \\"tag_name\\": \\"$LATEST_TAG\\"," ;;
  */cli.mjs.sha256) cat "$FIXTURES/cli.mjs.sha256" > "$out" ;;
  */cli.mjs) cat "$FIXTURES/cli.mjs" > "$out" ;;
  *) exit 22 ;;
esac
`,
    );
  });

  afterEach(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  it.each(['1.0.3', '2.0.0-beta.1'])('upgrades %s to the 2.0.0 stable release', installedVersion => {
    const result = runInstaller(installedVersion, '2.0.0');

    expect(result).toEqual({ version: '2.0.0', binary: releasedBinary });
  });

  it('leaves an up-to-date installation untouched', () => {
    const result = runInstaller('2.0.0', '2.0.0');

    expect(result).toEqual({ version: '2.0.0', binary: installedBinary });
  });
});

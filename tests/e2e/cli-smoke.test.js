import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const CLI_PATH = join(process.cwd(), 'dist', 'cli.mjs');
const ANSI_ESCAPE = new RegExp(String.raw`\u001b\[[0-9;?]*[A-Za-z]`, 'g');
const packageVersion = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')).version;

function runCli(args) {
  const result = spawnSync(process.execPath, [CLI_PATH, ...args], {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 15000,
    env: { ...process.env, FORCE_COLOR: '0' },
  });
  return {
    status: result.status,
    stdout: result.stdout.replace(ANSI_ESCAPE, ''),
    stderr: result.stderr.replace(ANSI_ESCAPE, ''),
  };
}

describe('built CLI binary', () => {
  beforeAll(() => {
    if (!existsSync(CLI_PATH)) {
      throw new Error('dist/cli.mjs is missing: run "npm run build" first');
    }
  });

  it('starts with a node shebang', () => {
    expect(readFileSync(CLI_PATH, 'utf8').startsWith('#!/usr/bin/env node\n')).toBe(true);
  });

  it('prints usage for --help and exits 0', () => {
    const { status, stdout } = runCli(['--help']);
    expect(status).toBe(0);
    expect(stdout).toContain('Usage: tvdev');
    expect(stdout).toContain('--headless');
  });

  it('prints the package version for --version', () => {
    const { status, stdout } = runCli(['--version']);
    expect(status).toBe(0);
    expect(stdout.trim()).toBe(packageVersion);
  });

  it('exits 2 and names an unknown argument', () => {
    const { status, stderr } = runCli(['--bogus']);
    expect(status).toBe(2);
    expect(stderr).toContain('Unknown argument: --bogus');
  });

  it('refuses to start the TUI without a TTY instead of crashing in Ink', () => {
    const { status, stderr } = runCli([]);
    expect(status).toBe(1);
    expect(stderr).toContain('interactive terminal (TTY) is required');
    expect(stderr).not.toContain('Raw mode is not supported');
  });

  it('renders the platform picker headless and exits 0', () => {
    const { status, stdout, stderr } = runCli(['--headless']);
    expect(stderr).not.toContain('ERROR');
    expect(status).toBe(0);
    expect(stdout).toContain('Select Platform');
    for (const platform of ['LG webOS', 'Samsung Tizen', 'Amazon Fire TV', 'Android TV']) {
      expect(stdout).toContain(platform);
    }
  });
});

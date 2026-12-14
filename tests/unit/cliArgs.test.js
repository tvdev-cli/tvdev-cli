import { describe, it, expect } from 'vitest';
import { parseCliArgs, USAGE } from '../../src/cli/args.js';
import { createHeadlessStdin } from '../../src/cli/headless.js';

describe('parseCliArgs', () => {
  it('opens the interactive TUI when no argument is given', () => {
    expect(parseCliArgs([])).toEqual({ mode: 'interactive' });
  });

  it.each([
    ['-h', 'help'],
    ['--help', 'help'],
    ['-v', 'version'],
    ['--version', 'version'],
    ['--headless', 'headless'],
  ])('maps %s to %s', (flag, mode) => {
    expect(parseCliArgs([flag])).toEqual({ mode });
  });

  it('rejects an unknown flag and names it', () => {
    expect(parseCliArgs(['--bogus'])).toEqual({ mode: 'invalid', argument: '--bogus' });
  });

  it('rejects extra arguments after a valid flag', () => {
    expect(parseCliArgs(['--help', 'extra'])).toEqual({ mode: 'invalid', argument: 'extra' });
  });

  it('lists every supported flag in the usage text', () => {
    for (const flag of ['--help', '--version', '--headless']) {
      expect(USAGE).toContain(flag);
    }
  });
});

describe('createHeadlessStdin', () => {
  it('looks like a TTY so Ink accepts raw mode without a real keyboard', () => {
    const stdin = createHeadlessStdin();
    expect(stdin.isTTY).toBe(true);
    expect(stdin.setRawMode(true)).toBe(stdin);
    expect(stdin.ref()).toBe(stdin);
    expect(stdin.unref()).toBe(stdin);
  });
});

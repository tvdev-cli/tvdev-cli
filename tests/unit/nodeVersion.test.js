import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseNodeMajor, evaluateNodeVersion, MINIMUM_NODE_MAJOR } from '../../src/runtime/nodeVersion.js';

describe('parseNodeMajor', () => {
  it.each([
    ['22.11.0', 22],
    ['v20.20.2', 20],
    ['22\n', 22],
    [' 18 ', 18],
  ])('reads %j as %i', (input, expected) => {
    expect(parseNodeMajor(input)).toBe(expected);
  });

  it.each([[''], ['lts/*'], [undefined]])('returns null for %j', input => {
    expect(parseNodeMajor(input)).toBeNull();
  });
});

describe('evaluateNodeVersion', () => {
  it('rejects versions below the minimum', () => {
    expect(evaluateNodeVersion('16.20.2')).toEqual({ major: 16, supported: false, isLts: true });
    expect(evaluateNodeVersion('18.20.4')).toEqual({ major: 18, supported: false, isLts: true });
  });

  it('accepts the minimum and flags odd releases as non-LTS', () => {
    expect(evaluateNodeVersion(`${MINIMUM_NODE_MAJOR}.0.0`).supported).toBe(true);
    expect(evaluateNodeVersion('23.1.0')).toEqual({ major: 23, supported: true, isLts: false });
  });

  it('honours a custom minimum', () => {
    expect(evaluateNodeVersion('20.0.0', 22).supported).toBe(false);
  });

  it('treats an unreadable version as unsupported', () => {
    expect(evaluateNodeVersion('garbage').supported).toBe(false);
  });
});

describe('.nvmrc', () => {
  it('pins a supported, even (LTS) Node major', () => {
    const pinned = evaluateNodeVersion(readFileSync('.nvmrc', 'utf8'));
    expect(pinned.supported).toBe(true);
    expect(pinned.isLts).toBe(true);
    expect([20, 22, 24]).toContain(pinned.major);
  });
});

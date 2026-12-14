import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from 'ink-testing-library';
import { execa } from 'execa';
import App from '../../src/App.js';
import { fakeExeca, missingToolExeca } from './fakeDevices.js';
import { resolveGlobalKey, GLOBAL_ACTIONS } from '../../src/navigation/globalKeys.js';

vi.mock('execa', () => ({ execa: vi.fn() }));

const flush = () => new Promise(resolve => setTimeout(resolve, 30));
const DOWN = '\u001B[B';

beforeEach(() => {
  vi.mocked(execa).mockImplementation(fakeExeca);
});
afterEach(() => cleanup());

async function openShellOnFireTv() {
  const view = render(<App />);
  await flush();
  view.stdin.write('3');
  await flush();
  for (let step = 0; step < 7; step += 1) {
    view.stdin.write(DOWN);
    await flush();
  }
  view.stdin.write('\r');
  await flush();
  return view;
}

describe('global keys', () => {
  it('q and p only act while the sidebar has focus', () => {
    expect(resolveGlobalKey({ input: 'q', key: {}, sidebarFocused: true })).toBe(GLOBAL_ACTIONS.EXIT);
    expect(resolveGlobalKey({ input: 'q', key: {}, sidebarFocused: false })).toBe(GLOBAL_ACTIONS.NONE);
    expect(resolveGlobalKey({ input: 'p', key: {}, sidebarFocused: false })).toBe(GLOBAL_ACTIONS.NONE);
  });

  it('Ctrl+C always exits and Esc returns to the sidebar', () => {
    expect(resolveGlobalKey({ input: 'c', key: { ctrl: true }, sidebarFocused: false })).toBe(GLOBAL_ACTIONS.EXIT);
    expect(resolveGlobalKey({ input: '', key: { escape: true }, sidebarFocused: false })).toBe(
      GLOBAL_ACTIONS.FOCUS_SIDEBAR,
    );
  });
});

describe('App', () => {
  it('typing q in the Shell input keeps the app open and the text in the field', async () => {
    const { stdin, lastFrame } = await openShellOnFireTv();
    expect(lastFrame()).toContain('Shell');
    stdin.write('q');
    await flush();
    expect(lastFrame()).toContain('$ q');
    expect(lastFrame()).toContain('Shell');
  });

  it('shows the install hint on every screen when the platform tool is missing', async () => {
    vi.mocked(execa).mockImplementation(missingToolExeca);
    const { stdin, lastFrame } = render(<App />);
    await flush();
    stdin.write('4');
    await flush();
    expect(lastFrame()).toContain('adb not found on PATH.');
    stdin.write(DOWN);
    await flush();
    stdin.write('\r');
    await flush();
    expect(lastFrame()).toContain('Device Manager');
    expect(lastFrame()).toContain('adb not found on PATH.');
  });
});

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as webos from '../../src/utils/webos.js';
import * as tizen from '../../src/utils/tizen.js';
import * as amazon from '../../src/utils/amazon.js';
import * as android from '../../src/utils/android.js';
import { NAV_ITEMS, PLATFORM_IDS } from '../../src/theme.js';
import {
  PLATFORM_API,
  PLATFORM_SCREENS,
  SCREEN_CALLS,
  KNOWN_CONTRACT_GAPS,
  screenCallsFor,
} from '../../src/platforms/contract.js';

const UTILS_MODULES = { webos, tizen, amazon, android };

const SCREEN_FILES = {
  dashboard: 'Dashboard.js',
  devices: 'Devices.js',
  generate: 'Generate.js',
  deploy: 'Deploy.js',
  apps: 'Apps.js',
  logs: 'Logs.js',
  transfer: 'Transfer.js',
  shell: 'Shell.js',
  inspector: 'Inspector.js',
  build: 'Build.js',
  emulator: 'Emulator.js',
  input: 'InputSim.js',
};

function exportedFunctionNames(module) {
  return Object.entries(module)
    .filter(([, value]) => typeof value === 'function')
    .map(([name]) => name)
    .sort();
}

function platformCallsInSource(source) {
  const memberCalls = [...source.matchAll(/\b(?:utils|webos|tizen|amazon|android)\.(\w+)\s*\(/g)].map(
    match => match[1],
  );
  const namedImports = [...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*'\.\.\/utils\/\w+\.js'/g)]
    .flatMap(match => match[1].split(','))
    .map(name => name.trim().split(/\s+as\s+/)[0])
    .filter(Boolean);
  return [...new Set([...memberCalls, ...namedImports])].sort();
}

function findKnownGap(platform, screen, call) {
  return KNOWN_CONTRACT_GAPS.find(gap => gap.platform === platform && gap.screen === screen && gap.call === call);
}

describe('platform contract: API surface', () => {
  it('declares every platform listed in PLATFORM_IDS', () => {
    expect(Object.keys(PLATFORM_API).sort()).toEqual([...PLATFORM_IDS].sort());
    expect(Object.keys(PLATFORM_SCREENS).sort()).toEqual([...PLATFORM_IDS].sort());
  });

  for (const platform of PLATFORM_IDS) {
    it(`${platform}: PLATFORM_API matches the functions exported by src/utils/${platform}.js`, () => {
      expect([...PLATFORM_API[platform]].sort()).toEqual(exportedFunctionNames(UTILS_MODULES[platform]));
    });

    it(`${platform}: exports an INSTALL_HINT string`, () => {
      expect(typeof UTILS_MODULES[platform].INSTALL_HINT).toBe('string');
      expect(UTILS_MODULES[platform].INSTALL_HINT.length).toBeGreaterThan(0);
    });
  }
});

describe('platform contract: visible screens', () => {
  for (const platform of PLATFORM_IDS) {
    it(`${platform}: PLATFORM_SCREENS matches NAV_ITEMS`, () => {
      expect(NAV_ITEMS[platform].map(item => item.id)).toEqual(PLATFORM_SCREENS[platform]);
    });

    for (const screen of PLATFORM_SCREENS[platform]) {
      it(`${platform}/${screen}: has a screen file and a declared call contract`, () => {
        expect(SCREEN_FILES[screen]).toBeDefined();
        expect(screenCallsFor(screen, platform)).not.toBeNull();
      });
    }
  }
});

describe('platform contract: every call a visible screen makes exists on the platform', () => {
  for (const platform of PLATFORM_IDS) {
    for (const screen of PLATFORM_SCREENS[platform]) {
      const calls = screenCallsFor(screen, platform) ?? { required: [] };
      for (const call of calls.required) {
        const gap = findKnownGap(platform, screen, call);
        const title = `${platform}/${screen} requires ${call}()`;
        if (gap) {
          it.skip(`${title} [pending: ${gap.reason}]`, () => {
            expect(PLATFORM_API[platform]).toContain(call);
          });
          continue;
        }
        it(title, () => {
          expect(PLATFORM_API[platform]).toContain(call);
          expect(typeof UTILS_MODULES[platform][call]).toBe('function');
        });
      }
    }
  }
});

describe.runIf(KNOWN_CONTRACT_GAPS.length > 0)('platform contract: known gaps are still real', () => {
  for (const gap of KNOWN_CONTRACT_GAPS) {
    it(`${gap.platform}/${gap.screen} still lacks ${gap.call}() (remove the gap entry once it is fixed)`, () => {
      expect(PLATFORM_SCREENS[gap.platform]).toContain(gap.screen);
      expect(SCREEN_CALLS[gap.screen][gap.platform].required).toContain(gap.call);
      expect(UTILS_MODULES[gap.platform][gap.call]).toBeUndefined();
    });
  }
});

describe('platform contract: screen sources call only declared functions', () => {
  for (const [screen, file] of Object.entries(SCREEN_FILES)) {
    it(`${file} calls nothing outside SCREEN_CALLS.${screen}`, () => {
      const source = readFileSync(resolve('src/screens', file), 'utf8');
      const declared = new Set(
        Object.values(SCREEN_CALLS[screen] ?? {}).flatMap(calls => [...calls.required, ...calls.optional]),
      );
      const undeclared = platformCallsInSource(source).filter(call => !declared.has(call));
      expect(undeclared).toEqual([]);
    });
  }
});

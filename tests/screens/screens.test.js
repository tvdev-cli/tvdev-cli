import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from 'ink-testing-library';
import { execa } from 'execa';
import { NAV_ITEMS, PLATFORM_IDS } from '../../src/theme.js';
import { PLATFORM_UTILS } from '../../src/platforms/index.js';
import Dashboard from '../../src/screens/Dashboard.js';
import Devices from '../../src/screens/Devices.js';
import Generate from '../../src/screens/Generate.js';
import Deploy from '../../src/screens/Deploy.js';
import Apps from '../../src/screens/Apps.js';
import Logs from '../../src/screens/Logs.js';
import Transfer from '../../src/screens/Transfer.js';
import Shell from '../../src/screens/Shell.js';
import Inspector from '../../src/screens/Inspector.js';
import Build from '../../src/screens/Build.js';
import Emulator from '../../src/screens/Emulator.js';
import InputSim from '../../src/screens/InputSim.js';
import { fakeExeca, missingToolExeca } from './fakeDevices.js';

vi.mock('execa', () => ({ execa: vi.fn() }));

const SCREENS = {
  dashboard: Dashboard,
  devices: Devices,
  generate: Generate,
  deploy: Deploy,
  apps: Apps,
  logs: Logs,
  transfer: Transfer,
  shell: Shell,
  inspector: Inspector,
  build: Build,
  emulator: Emulator,
  input: InputSim,
};

const EXPECTED_TEXT = {
  dashboard: 'Quick Actions',
  devices: 'Device Manager',
  generate: 'Generate App',
  deploy: 'Device:',
  apps: 'App Manager',
  logs: 'Log Viewer',
  transfer: 'File Transfer',
  shell: 'Shell',
  inspector: 'Debug Info|Web Inspector',
  build: 'Build',
  emulator: 'Emulator Manager',
  input: 'Input Simulator',
};

const flush = () => new Promise(resolve => setTimeout(resolve, 30));

async function selectedDeviceFor(platform) {
  const [device] = await PLATFORM_UTILS[platform].listDevices();
  return device;
}

beforeEach(() => {
  vi.mocked(execa).mockImplementation(fakeExeca);
});
afterEach(() => cleanup());

describe('every visible screen renders on every platform', () => {
  for (const platform of PLATFORM_IDS) {
    for (const { id } of NAV_ITEMS[platform]) {
      it(`${platform}/${id}`, async () => {
        const Screen = SCREENS[id];
        const currentDevice = await selectedDeviceFor(platform);
        const { lastFrame } = render(
          <Screen
            focused
            platform={platform}
            currentDevice={currentDevice}
            onDeviceChange={() => {}}
            onNavigate={() => {}}
          />,
        );
        await flush();
        expect(lastFrame()).toMatch(new RegExp(EXPECTED_TEXT[id]));
        expect(lastFrame()).not.toMatch(/TypeError|undefined:undefined|is not a function/);
      });
    }
  }
});

describe('screens explain a missing platform tool instead of failing silently', () => {
  const cases = [
    ['amazon', 'devices', 'adb not found on PATH'],
    ['android', 'apps', 'adb not found on PATH'],
    ['tizen', 'emulator', 'em-cli not found on PATH'],
    ['webos', 'apps', 'ares-install not found on PATH'],
  ];
  for (const [platform, id, message] of cases) {
    it(`${platform}/${id} shows "${message}"`, async () => {
      vi.mocked(execa).mockImplementation(missingToolExeca);
      const Screen = SCREENS[id];
      const currentDevice = platform === 'webos' ? { name: 'tv' } : { serial: '192.168.0.20:5555', name: 'TV' };
      const { lastFrame } = render(
        <Screen focused platform={platform} currentDevice={currentDevice} onDeviceChange={() => {}} />,
      );
      await flush();
      expect(lastFrame()).toContain(message);
    });
  }
});

describe('screen behaviour', () => {
  it('Apps on ADB shows running state and lists packages for the serial', async () => {
    const currentDevice = await selectedDeviceFor('android');
    const { lastFrame } = render(<Apps focused platform="android" currentDevice={currentDevice} />);
    await flush();
    expect(lastFrame()).toContain('com.example.tv');
    expect(lastFrame()).toContain('RUN');
    expect(
      vi
        .mocked(execa)
        .mock.calls.some(([, args]) => args.join(' ') === '-s 192.168.0.20:5555 shell pm list packages -3'),
    ).toBe(true);
  });

  it('Devices masks the webOS password field', async () => {
    const { lastFrame, stdin } = render(<Devices focused platform="webos" onDeviceChange={() => {}} />);
    await flush();
    stdin.write('a');
    await flush();
    for (let field = 0; field < 4; field += 1) {
      stdin.write('\t');
      await flush();
    }
    stdin.write('s3cret');
    await flush();
    expect(lastFrame()).not.toContain('s3cret');
    expect(lastFrame()).toContain('******');
  });

  it('Input Simulator sends the KEYCODE through adb to the selected serial', async () => {
    const currentDevice = await selectedDeviceFor('amazon');
    const { stdin } = render(<InputSim focused platform="amazon" currentDevice={currentDevice} />);
    await flush();
    stdin.write('\r');
    await flush();
    stdin.write('\r');
    await flush();
    expect(vi.mocked(execa)).toHaveBeenCalledWith(
      'adb',
      ['-s', '192.168.0.20:5555', 'shell', 'input', 'keyevent', 'KEYCODE_DPAD_UP'],
      { timeout: 5000 },
    );
  });
});

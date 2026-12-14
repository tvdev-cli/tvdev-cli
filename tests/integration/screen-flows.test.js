import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execaMock, resolveExeca, lastExecaCall } from '../unit/utils/execaMock.js';
import * as webos from '../../src/utils/webos.js';
import * as tizen from '../../src/utils/tizen.js';
import * as amazon from '../../src/utils/amazon.js';
import * as android from '../../src/utils/android.js';

vi.mock('execa', () => ({ execa: vi.fn() }));

beforeEach(() => execaMock.mockReset());

const SCREEN_DEVICE_EXPRESSION = 'currentDevice?.name ?? currentDevice?.serial';
const DEVICE_SCOPED_SCREENS = ['Apps.js', 'Deploy.js', 'Logs.js', 'Transfer.js', 'Shell.js', 'InputSim.js', 'Inspector.js'];
const DEPLOY_APP_ID_EXPRESSION = "pkgFile.replace(/.*\\//, '').replace(/[_\\.].*/, '')";

function screenSource(file) {
  return readFileSync(resolve('src/screens', file), 'utf8');
}

function resolveScreenDeviceId(currentDevice) {
  return currentDevice?.name ?? currentDevice?.serial;
}

function guessDeployAppId(pkgFile) {
  return pkgFile.replace(/.*\//, '').replace(/[_\.].*/, '');
}

async function selectFirstDevice(utils, stdout) {
  resolveExeca({ stdout });
  const [device] = await utils.listDevices();
  return device;
}

function pending(title, reason, fn) {
  it.skip(`${title} [pending: ${reason}]`, fn);
}

describe('screen sources still use the expressions these flows reproduce', () => {
  for (const file of DEVICE_SCOPED_SCREENS) {
    it(`${file} resolves the device as "${SCREEN_DEVICE_EXPRESSION}"`, () => {
      expect(screenSource(file)).toContain(SCREEN_DEVICE_EXPRESSION);
    });
  }

  it('Deploy.js guesses the app id from the package file name', () => {
    expect(screenSource('Deploy.js')).toContain(DEPLOY_APP_ID_EXPRESSION);
  });

  it('Emulator.js launches with { name } for every platform', () => {
    expect(screenSource('Emulator.js')).toContain('utils.launchEmulator({ name: avds[cursor].name })');
  });

  it('InputSim.js calls sendInput with the key only', () => {
    expect(screenSource('InputSim.js')).toContain('await sendInput(tvKey)');
  });
});

describe('webOS flows', () => {
  it('Apps/Logs/Transfer/Shell address the device by its ares name', async () => {
    resolveExeca({ stdout: JSON.stringify([{ name: 'livingroom', default: true }]) });
    const [device] = await webos.listDevices();
    const deviceId = resolveScreenDeviceId(device);
    resolveExeca();
    await webos.listInstalledApps(deviceId);
    expect(lastExecaCall().args).toEqual(['--list', '-d', 'livingroom']);
  });

  pending(
    'Deploy launches the installed app by its real id',
    'Deploy.js:83 cuts the ipk name at the first "." or "_", so com.example.app_1.0.0_all.ipk launches "com"',
    () => {
      expect(guessDeployAppId('./dist/com.example.app_1.0.0_all.ipk')).toBe('com.example.app');
    },
  );
});

describe('Tizen flows', () => {
  const SDB_OUTPUT = 'List of devices attached\n192.168.0.5:26101     device     QE55Q80A';

  it('Deploy installs with tizen -t <target name>, which accepts the sdb device name', async () => {
    const device = await selectFirstDevice(tizen, SDB_OUTPUT);
    resolveExeca();
    await tizen.installApp({ wgtPath: 'MyApp.wgt', serial: resolveScreenDeviceId(device) });
    expect(lastExecaCall().args).toEqual(['install', '-t', 'QE55Q80A', '-n', 'MyApp.wgt']);
  });

  pending(
    'Apps/Logs/Transfer/Shell pass the sdb serial to sdb -s',
    'screens send device.name (QE55Q80A) to sdb -s, which only accepts the serial (192.168.0.5:26101)',
    async () => {
      const device = await selectFirstDevice(tizen, SDB_OUTPUT);
      resolveExeca();
      await tizen.listInstalledApps(resolveScreenDeviceId(device));
      expect(lastExecaCall().args.slice(0, 2)).toEqual(['-s', '192.168.0.5:26101']);
    },
  );
});

describe('ADB flows (Fire TV and Android TV)', () => {
  const ADB_OUTPUT = 'List of devices attached\n192.168.0.20:5555 device product:mantis model:AFTMM device:mantis';

  for (const [platform, utils] of Object.entries({ amazon, android })) {
    it(`${platform}: Devices connects by host:port`, async () => {
      resolveExeca({ stdout: 'connected' });
      await utils.connectDevice({ host: '192.168.0.20', port: 5555 });
      expect(lastExecaCall().args).toEqual(['connect', '192.168.0.20:5555']);
    });

    pending(
      `${platform}: Apps/Deploy/Logs/Transfer/Shell pass the adb serial to -s`,
      'parseAdbDevices sets name to the model (AFTMM) and screens prefer name over serial, so adb -s AFTMM fails with "device not found"',
      async () => {
        const device = await selectFirstDevice(utils, ADB_OUTPUT);
        resolveExeca();
        await utils.installApp({ apkPath: 'app.apk', serial: resolveScreenDeviceId(device) });
        expect(lastExecaCall().args.slice(0, 2)).toEqual(['-s', '192.168.0.20:5555']);
      },
    );
  }

  pending(
    'android: Emulator launches the selected AVD',
    'Emulator.js:50 passes { name } but buildEmulatorArgs reads { avdName }, so it runs "emulator -avd undefined"',
    async () => {
      execaMock.mockReturnValueOnce(Promise.resolve({ stdout: '' }));
      await android.launchEmulator({ name: 'TV_API_34' });
      expect(lastExecaCall().args).toEqual(['-avd', 'TV_API_34']);
    },
  );

  pending(
    'amazon: Input Simulator sends the key to the selected device',
    'utils/amazon.js:89 runs inputd-cli on the host and never receives the device serial',
    async () => {
      resolveExeca();
      await amazon.sendInput('KEY_HOME');
      expect(lastExecaCall().file).toBe('adb');
    },
  );
});

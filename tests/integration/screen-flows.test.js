import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execaMock, resolveExeca, lastExecaCall, fakeDetachedProcess } from '../unit/utils/execaMock.js';
import * as webos from '../../src/utils/webos.js';
import * as tizen from '../../src/utils/tizen.js';
import * as amazon from '../../src/utils/amazon.js';
import * as android from '../../src/utils/android.js';
import { deviceIdOf, networkAddressOf } from '../../src/platforms/device.js';
import { resolveDeployAppId, parseTizenApplicationId } from '../../src/platforms/appId.js';

vi.mock('execa', () => ({ execa: vi.fn() }));

beforeEach(() => execaMock.mockReset());

const DEVICE_SCOPED_SCREENS = [
  'Apps.js',
  'Deploy.js',
  'Logs.js',
  'Transfer.js',
  'Shell.js',
  'InputSim.js',
  'Inspector.js',
];
const ADB_OUTPUT = 'List of devices attached\n192.168.0.20:5555 device product:mantis model:AFTMM device:mantis';
const SDB_OUTPUT = 'List of devices attached\n192.168.0.5:26101     device     QE55Q80A';
const workDir = mkdtempSync(join(tmpdir(), 'tvdev-flows-'));

afterAll(() => rmSync(workDir, { recursive: true, force: true }));

function screenSource(file) {
  return readFileSync(resolve('src/screens', file), 'utf8');
}

async function selectFirstDevice(utils, stdout) {
  resolveExeca({ stdout });
  const [device] = await utils.listDevices();
  return device;
}

describe('screens resolve the device through deviceIdOf', () => {
  for (const file of DEVICE_SCOPED_SCREENS) {
    it(`${file} uses deviceIdOf and never prefers the display name`, () => {
      const source = screenSource(file);
      expect(source).toContain('deviceIdOf(currentDevice)');
      expect(source).not.toContain('currentDevice?.name ?? currentDevice?.serial');
    });
  }
});

describe('webOS flows', () => {
  it('Apps/Logs/Transfer/Shell address the device by its ares name', async () => {
    const device = await selectFirstDevice(
      webos,
      'name deviceinfo connection profile\nlivingroom (default)  prisoner@10.0.0.2:9922  ssh  tv',
    );
    resolveExeca();
    await webos.listInstalledApps(deviceIdOf(device));
    expect(lastExecaCall().args).toEqual(['--list', '-d', 'livingroom']);
  });

  it('Deploy launches the installed app by the id in appinfo.json', async () => {
    const appDir = join(workDir, 'webapp');
    mkdirSync(appDir, { recursive: true });
    writeFileSync(join(appDir, 'appinfo.json'), JSON.stringify({ id: 'com.example.app', version: '1.0.0' }));
    await expect(resolveDeployAppId({ platform: 'webos', sourcePath: appDir })).resolves.toBe('com.example.app');
  });

  it('Deploy reports a missing appinfo.json instead of guessing', async () => {
    await expect(resolveDeployAppId({ platform: 'webos', sourcePath: join(workDir, 'missing') })).rejects.toThrow();
  });
});

describe('Tizen flows', () => {
  it('Apps/Logs/Transfer/Shell pass the sdb serial to sdb -s', async () => {
    const device = await selectFirstDevice(tizen, SDB_OUTPUT);
    resolveExeca();
    await tizen.listInstalledApps(deviceIdOf(device));
    expect(lastExecaCall().args.slice(0, 2)).toEqual(['-s', '192.168.0.5:26101']);
  });

  it('Deploy installs with tizen -s <serial>', async () => {
    const device = await selectFirstDevice(tizen, SDB_OUTPUT);
    resolveExeca();
    await tizen.installApp({ wgtPath: '/w/.buildResult/MyApp.wgt', serial: deviceIdOf(device) });
    expect(lastExecaCall().args).toEqual([
      'install',
      '-n',
      'MyApp.wgt',
      '-s',
      '192.168.0.5:26101',
      '--',
      '/w/.buildResult',
    ]);
  });

  it('Deploy launches the application id from config.xml', () => {
    const configXml =
      '<widget><tizen:application id="0ifISz74ep.BasicProject" package="0ifISz74ep" required_version="6.0"/></widget>';
    expect(parseTizenApplicationId(configXml)).toBe('0ifISz74ep.BasicProject');
  });

  it('Emulator lists and launches through em-cli', async () => {
    resolveExeca({ stdout: 'tv-6.0\n' });
    const [emulator] = await tizen.listEmulators();
    execaMock.mockReturnValueOnce(fakeDetachedProcess());
    await tizen.launchEmulator({ name: emulator.name });
    expect(lastExecaCall()).toMatchObject({ file: 'em-cli', args: ['launch', '-n', 'tv-6.0'] });
  });
});

describe('ADB flows (Fire TV and Android TV)', () => {
  for (const [platform, utils] of Object.entries({ amazon, android })) {
    it(`${platform}: Devices connects by host:port`, async () => {
      resolveExeca({ stdout: 'connected' });
      await utils.connectDevice({ host: '192.168.0.20', port: 5555 });
      expect(lastExecaCall().args).toEqual(['connect', '192.168.0.20:5555']);
    });

    it(`${platform}: Apps/Deploy/Logs/Transfer/Shell pass the adb serial to -s`, async () => {
      const device = await selectFirstDevice(utils, ADB_OUTPUT);
      resolveExeca();
      await utils.installApp({ apkPath: 'app.apk', serial: deviceIdOf(device) });
      expect(lastExecaCall().args.slice(0, 2)).toEqual(['-s', '192.168.0.20:5555']);
    });

    it(`${platform}: Devices only disconnects network devices`, async () => {
      const device = await selectFirstDevice(utils, ADB_OUTPUT);
      expect(networkAddressOf(device)).toEqual({ host: '192.168.0.20', port: 5555 });
      expect(networkAddressOf({ serial: 'R58M12ABC' })).toBeNull();
    });
  }

  it('Deploy launches the package name typed in the form', async () => {
    await expect(
      resolveDeployAppId({ platform: 'android', sourcePath: 'app.apk', packageName: ' com.example.tv ' }),
    ).resolves.toBe('com.example.tv');
    await expect(
      resolveDeployAppId({ platform: 'amazon', sourcePath: 'app.apk', packageName: '' }),
    ).resolves.toBeNull();
  });

  it('android: Emulator launches the selected AVD', async () => {
    execaMock.mockReturnValueOnce(fakeDetachedProcess());
    await android.launchEmulator({ name: 'TV_API_34' });
    expect(lastExecaCall().args).toEqual(['-avd', 'TV_API_34']);
  });

  it('amazon: Input Simulator sends the key to the selected device', async () => {
    const device = await selectFirstDevice(amazon, ADB_OUTPUT);
    resolveExeca();
    await amazon.sendInput({ key: 'KEY_HOME', serial: deviceIdOf(device) });
    expect(lastExecaCall()).toMatchObject({
      file: 'adb',
      args: ['-s', '192.168.0.20:5555', 'shell', 'input', 'keyevent', 'KEYCODE_HOME'],
    });
  });
});

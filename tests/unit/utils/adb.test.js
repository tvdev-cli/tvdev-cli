import { describe, it, expect, vi, beforeEach } from 'vitest';
import { execaMock, resolveExeca, rejectExeca, lastExecaCall } from './execaMock.js';
import * as amazon from '../../../src/utils/amazon.js';
import * as android from '../../../src/utils/android.js';

vi.mock('execa', () => ({ execa: vi.fn() }));

beforeEach(() => execaMock.mockReset());

const ADB_PLATFORMS = { amazon, android };

for (const [platform, utils] of Object.entries(ADB_PLATFORMS)) {
  describe(`${platform} adb utilities`, () => {
    it('checkAvailable reflects whether adb answers', async () => {
      resolveExeca({ stdout: 'Android Debug Bridge version 1.0.41' });
      await expect(utils.checkAvailable()).resolves.toBe(true);
      expect(lastExecaCall()).toEqual({ file: 'adb', args: ['version'], options: { timeout: 5000 } });
      rejectExeca('spawn adb ENOENT');
      await expect(utils.checkAvailable()).resolves.toBe(false);
    });

    it('listDevices parses adb devices -l and keeps only ready devices', async () => {
      resolveExeca({
        stdout: [
          'List of devices attached',
          '192.168.0.20:5555      device product:mantis model:AFTMM device:mantis transport_id:3',
          'R58M12ABC              unauthorized usb:1-1 transport_id:4',
        ].join('\n'),
      });
      const devices = await utils.listDevices();
      expect(devices).toHaveLength(1);
      expect(devices[0]).toMatchObject({ serial: '192.168.0.20:5555', host: '192.168.0.20', port: '5555', name: 'AFTMM' });
      expect(lastExecaCall()).toMatchObject({ file: 'adb', args: ['devices', '-l'] });
    });

    it('connectDevice and disconnectDevice default to port 5555', async () => {
      resolveExeca({ stdout: 'connected to 192.168.0.20:5555' });
      await expect(utils.connectDevice({ host: '192.168.0.20' })).resolves.toBe('connected to 192.168.0.20:5555');
      expect(lastExecaCall()).toMatchObject({ file: 'adb', args: ['connect', '192.168.0.20:5555'], options: { timeout: 15000 } });
      resolveExeca();
      await utils.disconnectDevice({ host: '192.168.0.20', port: 5556 });
      expect(lastExecaCall()).toMatchObject({ file: 'adb', args: ['disconnect', '192.168.0.20:5556'] });
    });

    it('installApp replaces by default and returns stdout plus stderr', async () => {
      resolveExeca({ stdout: 'Performing Streamed Install\n', stderr: 'Success' });
      await expect(utils.installApp({ apkPath: 'app.apk', serial: 's1' })).resolves.toBe('Performing Streamed Install\nSuccess');
      expect(lastExecaCall()).toEqual({ file: 'adb', args: ['-s', 's1', 'install', '-r', 'app.apk'], options: { timeout: 120000 } });
    });

    it('launchApp, stopApp and removeApp target the serial', async () => {
      resolveExeca();
      await utils.launchApp({ packageName: 'com.a', activity: '.Main', serial: 's1' });
      expect(lastExecaCall().args).toEqual(['-s', 's1', 'shell', 'am', 'start', '-n', 'com.a/.Main']);
      resolveExeca();
      await utils.stopApp({ packageName: 'com.a', serial: 's1' });
      expect(lastExecaCall().args).toEqual(['-s', 's1', 'shell', 'am', 'force-stop', 'com.a']);
      resolveExeca();
      await utils.removeApp({ packageName: 'com.a', serial: 's1' });
      expect(lastExecaCall().args).toEqual(['-s', 's1', 'uninstall', 'com.a']);
    });

    it('listInstalledApps lists third-party packages for the given serial', async () => {
      resolveExeca({ stdout: 'package:com.a\npackage:com.b\n' });
      await expect(utils.listInstalledApps('s1')).resolves.toEqual([
        { id: 'com.a', version: '' },
        { id: 'com.b', version: '' },
      ]);
      expect(lastExecaCall().args).toEqual(['-s', 's1', 'shell', 'pm', 'list', 'packages', '-3']);
    });

    it('pushFiles, pullFiles and runShellCommand never enable a local shell', async () => {
      resolveExeca();
      await utils.pushFiles({ localPath: './a', remotePath: '/sdcard/a', serial: 's1' });
      expect(lastExecaCall().args).toEqual(['-s', 's1', 'push', './a', '/sdcard/a']);
      resolveExeca();
      await utils.pullFiles({ remotePath: '/sdcard/a', localPath: './a', serial: 's1' });
      expect(lastExecaCall().args).toEqual(['-s', 's1', 'pull', '/sdcard/a', './a']);
      resolveExeca({ stdout: 'u0_a1', stderr: '' });
      await expect(utils.runShellCommand({ command: 'id; ls', serial: 's1' })).resolves.toBe('u0_a1');
      const { args, options } = lastExecaCall();
      expect(args).toEqual(['-s', 's1', 'shell', 'id; ls']);
      expect(options.shell).toBeUndefined();
    });

    it('spawnLogStream returns the logcat subprocess without a timeout', () => {
      const subprocess = { pid: 3 };
      execaMock.mockReturnValueOnce(subprocess);
      expect(utils.spawnLogStream({ serial: 's1' })).toBe(subprocess);
      expect(lastExecaCall()).toEqual({ file: 'adb', args: ['-s', 's1', 'logcat'], options: { timeout: 0 } });
    });
  });
}

describe('amazon-only utilities', () => {
  it('sendInput runs inputd-cli send on the host', async () => {
    resolveExeca({ stdout: 'ok' });
    await expect(amazon.sendInput('KEY_HOME')).resolves.toBe('ok');
    expect(lastExecaCall()).toEqual({ file: 'inputd-cli', args: ['send', 'KEY_HOME'], options: { timeout: 5000 } });
  });

  it('loggingCtl forwards the action', async () => {
    resolveExeca({ stdout: 'enabled' });
    await expect(amazon.loggingCtl('enable')).resolves.toBe('enabled');
    expect(lastExecaCall()).toMatchObject({ file: 'LoggingCtl', args: ['enable'] });
  });
});

describe('android-only utilities', () => {
  it('buildProject runs the gradle wrapper inside the project dir and parses the result', async () => {
    resolveExeca({ stdout: 'BUILD SUCCESSFUL in 9s', stderr: '' });
    await expect(android.buildProject({ projectDir: '/work/tv', useWrapper: true })).resolves.toEqual({
      success: true,
      failed: false,
      apkPath: null,
    });
    expect(lastExecaCall()).toEqual({ file: './gradlew', args: ['assembleDebug'], options: { cwd: '/work/tv', timeout: 300000 } });
  });

  it('buildProject falls back to a global gradle and a custom task', async () => {
    resolveExeca({ stdout: 'BUILD FAILED' });
    await expect(android.buildProject({ projectDir: '/work/tv', task: 'clean' })).resolves.toMatchObject({ failed: true });
    expect(lastExecaCall()).toMatchObject({ file: 'gradle', args: ['clean'] });
  });

  it('listAvds parses avdmanager list avd', async () => {
    resolveExeca({ stdout: '    Name: TV_API_34\n    API level: 34' });
    await expect(android.listAvds()).resolves.toEqual([{ name: 'TV_API_34', type: '', api: '34' }]);
    expect(lastExecaCall()).toMatchObject({ file: 'avdmanager', args: ['list', 'avd'] });
  });

  it('launchEmulator starts a detached emulator for the given avdName', async () => {
    const subprocess = Promise.resolve({ stdout: '' });
    execaMock.mockReturnValueOnce(subprocess);
    await android.launchEmulator({ avdName: 'TV_API_34' });
    expect(lastExecaCall()).toEqual({ file: 'emulator', args: ['-avd', 'TV_API_34'], options: { timeout: 0, detached: true } });
  });
});

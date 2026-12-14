import { describe, it, expect, vi, beforeEach } from 'vitest';
import { execaMock, resolveExeca, rejectExeca, lastExecaCall, fakeDetachedProcess } from './execaMock.js';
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
      expect(devices[0]).toMatchObject({
        serial: '192.168.0.20:5555',
        host: '192.168.0.20',
        port: '5555',
        name: 'AFTMM',
      });
      expect(lastExecaCall()).toMatchObject({ file: 'adb', args: ['devices', '-l'] });
    });

    it('connectDevice and disconnectDevice default to port 5555', async () => {
      resolveExeca({ stdout: 'connected to 192.168.0.20:5555' });
      await expect(utils.connectDevice({ host: '192.168.0.20' })).resolves.toBe('connected to 192.168.0.20:5555');
      expect(lastExecaCall()).toMatchObject({
        file: 'adb',
        args: ['connect', '192.168.0.20:5555'],
        options: { timeout: 15000 },
      });
      resolveExeca();
      await utils.disconnectDevice({ host: '192.168.0.20', port: 5556 });
      expect(lastExecaCall()).toMatchObject({ file: 'adb', args: ['disconnect', '192.168.0.20:5556'] });
    });

    it('installApp replaces by default and returns stdout plus stderr', async () => {
      resolveExeca({ stdout: 'Performing Streamed Install\n', stderr: 'Success' });
      await expect(utils.installApp({ apkPath: 'app.apk', serial: 's1' })).resolves.toBe(
        'Performing Streamed Install\nSuccess',
      );
      expect(lastExecaCall()).toEqual({
        file: 'adb',
        args: ['-s', 's1', 'install', '-r', 'app.apk'],
        options: { timeout: 120000 },
      });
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

    it('launchApp without an activity uses monkey with the Leanback launcher category', async () => {
      resolveExeca({ stdout: 'Events injected: 1' });
      await expect(utils.launchApp({ packageName: 'com.a', serial: 's1' })).resolves.toBe('Launched com.a');
      expect(lastExecaCall()).toMatchObject({
        file: 'adb',
        args: ['-s', 's1', 'shell', 'monkey', '-p', 'com.a', '-c', 'android.intent.category.LEANBACK_LAUNCHER', '1'],
        options: { reject: false },
      });
    });

    it('launchApp falls back to the regular launcher category, then fails clearly', async () => {
      resolveExeca({ stdout: '** No activities found to run, monkey aborted.' });
      resolveExeca({ stdout: 'Events injected: 1' });
      await expect(utils.launchApp({ packageName: 'com.a', serial: 's1' })).resolves.toBe('Launched com.a');
      expect(lastExecaCall().args).toContain('android.intent.category.LAUNCHER');

      resolveExeca({ stdout: '** No activities found to run, monkey aborted.' });
      resolveExeca({ stderr: '** No activities found to run, monkey aborted.' });
      await expect(utils.launchApp({ packageName: 'com.b', serial: 's1' })).rejects.toThrow(
        'No launchable activity found in com.b',
      );
    });

    it('launchApp with an explicit activity reports am start errors', async () => {
      resolveExeca({ stdout: 'Error: Activity class {com.a/.Missing} does not exist.' });
      await expect(utils.launchApp({ packageName: 'com.a', activity: '.Missing', serial: 's1' })).rejects.toThrow(
        'does not exist',
      );
    });

    it('listRunningApps returns process names from ps', async () => {
      resolveExeca({ stdout: 'NAME\ninit\ncom.a\ncom.b:remote\n' });
      await expect(utils.listRunningApps('s1')).resolves.toEqual(['init', 'com.a', 'com.b:remote']);
      expect(lastExecaCall().args).toEqual(['-s', 's1', 'shell', 'ps -A -o NAME 2>/dev/null || ps']);
    });

    it('connectDevice rejects when adb prints a failure with exit code 0', async () => {
      resolveExeca({ stdout: 'failed to connect to 192.168.0.99:5555' });
      await expect(utils.connectDevice({ host: '192.168.0.99' })).rejects.toThrow('failed to connect');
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
  it('sendInput sends the mapped KEYCODE to the selected device over adb', async () => {
    resolveExeca();
    await amazon.sendInput({ key: 'KEY_HOME', serial: '192.168.0.20:5555' });
    expect(lastExecaCall()).toEqual({
      file: 'adb',
      args: ['-s', '192.168.0.20:5555', 'shell', 'input', 'keyevent', 'KEYCODE_HOME'],
      options: { timeout: 5000 },
    });
  });

  it('sendInput rejects unknown keys without running adb', async () => {
    await expect(amazon.sendInput({ key: 'KEY_NOPE', serial: 's1' })).rejects.toThrow('Unknown Fire TV key');
    expect(execaMock).not.toHaveBeenCalled();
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
    expect(lastExecaCall()).toEqual({
      file: './gradlew',
      args: ['assembleDebug'],
      options: { cwd: '/work/tv', timeout: 300000 },
    });
  });

  it('buildProject falls back to a global gradle and a custom task', async () => {
    resolveExeca({ stdout: 'BUILD FAILED' });
    await expect(android.buildProject({ projectDir: '/work/tv', task: 'clean' })).resolves.toMatchObject({
      failed: true,
    });
    expect(lastExecaCall()).toMatchObject({ file: 'gradle', args: ['clean'] });
  });

  it('listEmulators parses emulator -list-avds and skips log noise', async () => {
    resolveExeca({ stdout: 'INFO    | Storing crashdata in: /tmp\nTV_API_34\nTV_4K\n' });
    await expect(android.listEmulators()).resolves.toEqual([
      { name: 'TV_API_34', type: '', api: '' },
      { name: 'TV_4K', type: '', api: '' },
    ]);
    expect(lastExecaCall()).toMatchObject({ file: 'emulator', args: ['-list-avds'] });
  });

  it('launchEmulator starts the selected AVD detached and returns once it spawned', async () => {
    execaMock.mockReturnValueOnce(fakeDetachedProcess());
    await expect(android.launchEmulator({ name: 'TV_API_34' })).resolves.toBe('Emulator TV_API_34 is starting');
    expect(lastExecaCall()).toEqual({
      file: 'emulator',
      args: ['-avd', 'TV_API_34'],
      options: { detached: true, stdio: 'ignore', timeout: 0 },
    });
  });

  it('launchEmulator surfaces a missing emulator binary', async () => {
    const missing = Object.assign(new Error('spawn emulator ENOENT'), { code: 'ENOENT' });
    execaMock.mockReturnValueOnce(fakeDetachedProcess({ failWith: missing }));
    await expect(android.launchEmulator({ name: 'TV_API_34' })).rejects.toMatchObject({ code: 'ENOENT' });
  });
});

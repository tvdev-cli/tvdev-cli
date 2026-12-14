import { describe, it, expect, vi, beforeEach } from 'vitest';
import { execaMock, resolveExeca, rejectExeca, lastExecaCall } from './execaMock.js';
import * as webos from '../../../src/utils/webos.js';

vi.mock('execa', () => ({ execa: vi.fn() }));

beforeEach(() => execaMock.mockReset());

describe('webos.checkAvailable', () => {
  it('returns true when ares-setup-device answers', async () => {
    resolveExeca({ stdout: '2.4.0' });
    await expect(webos.checkAvailable()).resolves.toBe(true);
    expect(lastExecaCall()).toEqual({ file: 'ares-setup-device', args: ['--version'], options: { timeout: 5000 } });
  });

  it('returns false when ares-cli is missing', async () => {
    rejectExeca('spawn ares-setup-device ENOENT');
    await expect(webos.checkAvailable()).resolves.toBe(false);
  });
});

describe('webos.listDevices', () => {
  it('parses the JSON printed by --listfull', async () => {
    const devices = [{ name: 'emulator', profile: 'tv' }];
    resolveExeca({ stdout: JSON.stringify(devices) });
    await expect(webos.listDevices()).resolves.toEqual(devices);
    expect(lastExecaCall()).toMatchObject({ file: 'ares-setup-device', args: ['--listfull'] });
  });

  it('falls back to the table parser when the output is not JSON', async () => {
    resolveExeca({ stdout: 'name host port username\nmytv 192.168.1.10 22 root' });
    await expect(webos.listDevices()).resolves.toEqual([
      { name: 'mytv', host: '192.168.1.10', port: '22', username: 'root', default: false },
    ]);
  });

  it('propagates execa failures', async () => {
    rejectExeca('ares-setup-device: not found');
    await expect(webos.listDevices()).rejects.toThrow('not found');
  });
});

describe('webos device management', () => {
  it('addDevice builds --add with every --info pair', async () => {
    resolveExeca({ stdout: 'added' });
    await expect(webos.addDevice({ name: 'tv', host: '10.0.0.2', port: 9922, username: 'prisoner' })).resolves.toBe('added');
    expect(lastExecaCall()).toEqual({
      file: 'ares-setup-device',
      args: ['--add', 'tv', '--info', 'host=10.0.0.2', '--info', 'port=9922', '--info', 'username=prisoner'],
      options: { timeout: 15000 },
    });
  });

  it('removeDevice and setDefaultDevice target the device by name', async () => {
    resolveExeca();
    await webos.removeDevice('tv');
    expect(lastExecaCall().args).toEqual(['--remove', 'tv']);
    resolveExeca();
    await webos.setDefaultDevice('tv');
    expect(lastExecaCall().args).toEqual(['--default', 'tv']);
  });
});

describe('webos app lifecycle', () => {
  it('listTemplates parses ares-generate --list', async () => {
    resolveExeca({ stdout: 'Available templates:\nwebapp        Basic web application' });
    await expect(webos.listTemplates()).resolves.toEqual([{ name: 'webapp', description: 'Basic web application' }]);
    expect(lastExecaCall()).toMatchObject({ file: 'ares-generate', args: ['--list'] });
  });

  it('generateApp passes template, output dir and properties', async () => {
    resolveExeca({ stdout: 'Generating webapp in ./myapp' });
    await webos.generateApp({ template: 'webapp', outDir: './myapp', appId: 'com.example.app', title: 'My App' });
    expect(lastExecaCall()).toMatchObject({
      file: 'ares-generate',
      args: ['-t', 'webapp', './myapp', '-p', 'id=com.example.app', '-p', 'title=My App', '-p', 'version=1.0.0'],
    });
  });

  it('packageApp returns the ipk path parsed from the output', async () => {
    resolveExeca({ stdout: 'Create com.example.app_1.0.0_all.ipk to ./dist' });
    await expect(webos.packageApp({ appDir: './myapp', outDir: './dist' })).resolves.toEqual({
      output: 'Create com.example.app_1.0.0_all.ipk to ./dist',
      pkgFile: './dist/com.example.app_1.0.0_all.ipk',
    });
    expect(lastExecaCall()).toMatchObject({ file: 'ares-package', args: ['./myapp', '-o', './dist'] });
  });

  it('installApp, removeApp, launchApp and closeApp use -d for the device', async () => {
    resolveExeca();
    await webos.installApp({ ipkPath: 'a.ipk', device: 'tv' });
    expect(lastExecaCall()).toMatchObject({ file: 'ares-install', args: ['a.ipk', '-d', 'tv'] });
    resolveExeca();
    await webos.removeApp({ appId: 'com.a', device: 'tv' });
    expect(lastExecaCall()).toMatchObject({ file: 'ares-install', args: ['--remove', 'com.a', '-d', 'tv'] });
    resolveExeca();
    await webos.launchApp({ appId: 'com.a', device: 'tv' });
    expect(lastExecaCall()).toMatchObject({ file: 'ares-launch', args: ['com.a', '-d', 'tv'] });
    resolveExeca();
    await webos.closeApp({ appId: 'com.a', device: 'tv' });
    expect(lastExecaCall()).toMatchObject({ file: 'ares-launch', args: ['com.a', '--close', '-d', 'tv'] });
  });

  it('listInstalledApps and listRunningApps parse their outputs', async () => {
    resolveExeca({ stdout: 'com.a 1.0.0 App A\ncom.b' });
    await expect(webos.listInstalledApps('tv')).resolves.toEqual([
      { id: 'com.a', version: '1.0.0', title: 'App A' },
      { id: 'com.b', version: '', title: '' },
    ]);
    expect(lastExecaCall()).toMatchObject({ file: 'ares-install', args: ['--list', '-d', 'tv'] });
    resolveExeca({ stdout: 'Running apps:\ncom.a\n' });
    await expect(webos.listRunningApps('tv')).resolves.toEqual(['com.a']);
    expect(lastExecaCall()).toMatchObject({ file: 'ares-launch', args: ['--running', '-d', 'tv'] });
  });
});

describe('webos device I/O', () => {
  it('pushFiles and pullFiles map source and destination', async () => {
    resolveExeca();
    await webos.pushFiles({ localPath: './a', remotePath: '/tmp/a', device: 'tv' });
    expect(lastExecaCall()).toMatchObject({ file: 'ares-push', args: ['./a', '/tmp/a', '-d', 'tv'] });
    resolveExeca();
    await webos.pullFiles({ remotePath: '/tmp/a', localPath: './a', device: 'tv' });
    expect(lastExecaCall()).toMatchObject({ file: 'ares-pull', args: ['/tmp/a', './a', '-d', 'tv'] });
  });

  it('runShellCommand joins stdout and stderr and passes the command as one argument', async () => {
    resolveExeca({ stdout: 'out', stderr: 'err' });
    await expect(webos.runShellCommand({ command: 'ls -la; id', device: 'tv' })).resolves.toBe('outerr');
    const { file, args, options } = lastExecaCall();
    expect(file).toBe('ares-shell');
    expect(args).toEqual(['-d', 'tv', '--cmd', 'ls -la; id']);
    expect(options.shell).toBeUndefined();
  });

  it('spawnLogStream returns the subprocess without a timeout', () => {
    const subprocess = { pid: 1 };
    execaMock.mockReturnValueOnce(subprocess);
    expect(webos.spawnLogStream({ device: 'tv', lines: 50 })).toBe(subprocess);
    expect(lastExecaCall()).toEqual({ file: 'ares-log', args: ['-d', 'tv', '-f', '-n', '50'], options: { timeout: 0 } });
  });

  it('getDeviceInfo and launchInspector call the matching ares tools', async () => {
    resolveExeca({ stdout: 'info' });
    await expect(webos.getDeviceInfo('tv')).resolves.toBe('info');
    expect(lastExecaCall()).toMatchObject({ file: 'ares-device', args: ['-d', 'tv'] });
    resolveExeca({ stdout: 'http://localhost:9998' });
    await expect(webos.launchInspector({ appId: 'com.a', device: 'tv' })).resolves.toBe('http://localhost:9998');
    expect(lastExecaCall()).toMatchObject({ file: 'ares-inspect', args: ['com.a', '-d', 'tv'] });
  });
});

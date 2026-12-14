import { describe, it, expect, vi, beforeEach } from 'vitest';
import { execaMock, resolveExeca, rejectExeca, lastExecaCall } from './execaMock.js';
import * as tizen from '../../../src/utils/tizen.js';

vi.mock('execa', () => ({ execa: vi.fn() }));

beforeEach(() => execaMock.mockReset());

describe('tizen.checkAvailable', () => {
  it('returns true when sdb answers', async () => {
    resolveExeca({ stdout: 'Smart Development Bridge version 4.2.25' });
    await expect(tizen.checkAvailable()).resolves.toBe(true);
    expect(lastExecaCall()).toEqual({ file: 'sdb', args: ['version'], options: { timeout: 5000 } });
  });

  it('returns false when sdb is missing', async () => {
    rejectExeca('spawn sdb ENOENT');
    await expect(tizen.checkAvailable()).resolves.toBe(false);
  });
});

describe('tizen device management', () => {
  it('listDevices parses sdb devices and drops offline targets', async () => {
    resolveExeca({
      stdout: 'List of devices attached\n192.168.0.5:26101     device     QE55Q80A\nemulator-26101   offline   T-samsung-6.0',
    });
    await expect(tizen.listDevices()).resolves.toEqual([
      { name: 'QE55Q80A', serial: '192.168.0.5:26101', host: '192.168.0.5', port: '26101', status: 'device', default: false },
    ]);
    expect(lastExecaCall()).toMatchObject({ file: 'sdb', args: ['devices'] });
  });

  it('connectDevice and disconnectDevice default to port 26101', async () => {
    resolveExeca({ stdout: 'connected to 192.168.0.5:26101' });
    await expect(tizen.connectDevice({ host: '192.168.0.5' })).resolves.toBe('connected to 192.168.0.5:26101');
    expect(lastExecaCall()).toMatchObject({ file: 'sdb', args: ['connect', '192.168.0.5:26101'] });
    resolveExeca();
    await tizen.disconnectDevice({ host: '192.168.0.5', port: 26102 });
    expect(lastExecaCall()).toMatchObject({ file: 'sdb', args: ['disconnect', '192.168.0.5:26102'] });
  });
});

describe('tizen project lifecycle', () => {
  it('listTemplates parses numbered template lines', async () => {
    resolveExeca({ stdout: 'Templates:\n1. BasicEmptyProject  Basic empty project\n2. WebBasicapp' });
    await expect(tizen.listTemplates()).resolves.toEqual([
      { name: 'BasicEmptyProject', description: 'Basic empty project' },
      { name: 'WebBasicapp', description: '' },
    ]);
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['list-templates'] });
  });

  it('generateApp, buildApp and packageApp call the tizen CLI', async () => {
    resolveExeca({ stdout: 'created' });
    await tizen.generateApp({ name: 'MyApp', outDir: './apps' });
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['create', 'web-project', '-t', 'WebBasicapp', '-n', 'MyApp', '--', './apps'] });

    resolveExeca({ stdout: 'build ok', stderr: ' warn' });
    await expect(tizen.buildApp({ projectDir: './apps/MyApp' })).resolves.toBe('build ok warn');
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['build-web', '--', './apps/MyApp'] });

    resolveExeca({ stdout: 'Package File Location: /work/MyApp/MyApp.wgt' });
    await expect(tizen.packageApp({ projectDir: '/work/MyApp', cert: 'tv-cert' })).resolves.toEqual({
      output: 'Package File Location: /work/MyApp/MyApp.wgt',
      pkgFile: '/work/MyApp/MyApp.wgt',
    });
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['package', '-t', 'wgt', '-s', 'tv-cert', '--', '/work/MyApp'] });
  });

  it('installApp, launchApp and removeApp target the device with -t', async () => {
    resolveExeca();
    await tizen.installApp({ wgtPath: 'MyApp.wgt', serial: 'QE55Q80A' });
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['install', '-t', 'QE55Q80A', '-n', 'MyApp.wgt'] });
    resolveExeca();
    await tizen.launchApp({ appId: 'abc.MyApp', serial: 'QE55Q80A' });
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['run', '-p', 'abc.MyApp', '-t', 'QE55Q80A'] });
    resolveExeca();
    await tizen.removeApp({ appId: 'abc.MyApp', serial: 'QE55Q80A' });
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['uninstall', '-p', 'abc.MyApp', '-t', 'QE55Q80A'] });
  });

  it('listInstalledApps runs pkgcmd through sdb -s and parses pkgids', async () => {
    resolveExeca({ stdout: 'pkg_type [wgt]\tpkgid [x]\tpkgid : abc.MyApp version : 1.0.0' });
    await expect(tizen.listInstalledApps('192.168.0.5:26101')).resolves.toEqual([{ id: 'abc.MyApp', version: '1.0.0' }]);
    expect(lastExecaCall()).toMatchObject({ file: 'sdb', args: ['-s', '192.168.0.5:26101', 'shell', '0 pkgcmd -l'] });
  });
});

describe('tizen device I/O', () => {
  it('pushFiles, pullFiles and runShellCommand use sdb -s', async () => {
    resolveExeca();
    await tizen.pushFiles({ localPath: './a', remotePath: '/tmp/a', serial: 's1' });
    expect(lastExecaCall()).toMatchObject({ file: 'sdb', args: ['-s', 's1', 'push', './a', '/tmp/a'] });
    resolveExeca();
    await tizen.pullFiles({ remotePath: '/tmp/a', localPath: './a', serial: 's1' });
    expect(lastExecaCall()).toMatchObject({ file: 'sdb', args: ['-s', 's1', 'pull', '/tmp/a', './a'] });
    resolveExeca({ stdout: 'root' });
    await expect(tizen.runShellCommand({ command: 'whoami', serial: 's1' })).resolves.toBe('root');
    expect(lastExecaCall()).toMatchObject({ file: 'sdb', args: ['-s', 's1', 'shell', 'whoami'] });
  });

  it('spawnLogStream streams dlog without a timeout', () => {
    const subprocess = { pid: 2 };
    execaMock.mockReturnValueOnce(subprocess);
    expect(tizen.spawnLogStream({ serial: 's1' })).toBe(subprocess);
    expect(lastExecaCall()).toEqual({ file: 'sdb', args: ['-s', 's1', 'dlog', '-v', 'time'], options: { timeout: 0 } });
  });

  it('launchEmulator calls the tizen CLI with --name', async () => {
    resolveExeca({ stdout: 'launched' });
    await expect(tizen.launchEmulator({ name: 'tv-6.0' })).resolves.toBe('launched');
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['launch', '--name', 'tv-6.0'] });
  });
});

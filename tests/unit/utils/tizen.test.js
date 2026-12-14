import { describe, it, expect, vi, beforeEach } from 'vitest';
import { execaMock, resolveExeca, rejectExeca, lastExecaCall, fakeDetachedProcess } from './execaMock.js';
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
      stdout:
        'List of devices attached\n192.168.0.5:26101     device     QE55Q80A\nemulator-26101   offline   T-samsung-6.0',
    });
    await expect(tizen.listDevices()).resolves.toEqual([
      {
        name: 'QE55Q80A',
        serial: '192.168.0.5:26101',
        host: '192.168.0.5',
        port: '26101',
        status: 'device',
        default: false,
      },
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
  it('listTemplates runs tizen list web-project for the profile', async () => {
    resolveExeca({ stdout: 'Templates:\n1. BasicEmptyProject  Basic empty project\n2. WebBasicapp' });
    await expect(tizen.listTemplates({ profile: 'tv-samsung-6.0' })).resolves.toEqual([
      { name: 'BasicEmptyProject', description: 'Basic empty project' },
      { name: 'WebBasicapp', description: '' },
    ]);
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['list', 'web-project', '-p', 'tv-samsung-6.0'] });
  });

  it('generateApp passes the profile, template, name and output path', async () => {
    resolveExeca({ stdout: 'created' });
    await tizen.generateApp({
      name: 'MyApp',
      outDir: './apps',
      template: 'BasicEmptyProject',
      profile: 'tv-samsung-6.0',
    });
    expect(lastExecaCall()).toMatchObject({
      file: 'tizen',
      args: ['create', 'web-project', '-p', 'tv-samsung-6.0', '-t', 'BasicEmptyProject', '-n', 'MyApp', '--', './apps'],
    });
  });

  it('buildApp runs build-web on the project', async () => {
    resolveExeca({ stdout: 'build ok', stderr: ' warn' });
    await expect(tizen.buildApp({ projectDir: './apps/MyApp' })).resolves.toBe('build ok warn');
    expect(lastExecaCall()).toMatchObject({ file: 'tizen', args: ['build-web', '--', './apps/MyApp'] });
  });

  it('packageApp signs the .buildResult output and reports the wgt inside it', async () => {
    resolveExeca({ stdout: 'Package File Location: /work/MyApp/.buildResult/MyApp.wgt' });
    await expect(tizen.packageApp({ projectDir: '/work/MyApp', cert: 'tv-cert' })).resolves.toEqual({
      output: 'Package File Location: /work/MyApp/.buildResult/MyApp.wgt',
      pkgFile: '/work/MyApp/.buildResult/MyApp.wgt',
    });
    expect(lastExecaCall()).toMatchObject({
      file: 'tizen',
      args: ['package', '-t', 'wgt', '-s', 'tv-cert', '--', '/work/MyApp/.buildResult'],
    });
  });

  it('installApp, launchApp and removeApp target the sdb serial with -s', async () => {
    resolveExeca();
    await tizen.installApp({ wgtPath: '/work/MyApp/.buildResult/MyApp.wgt', serial: '192.168.0.5:26101' });
    expect(lastExecaCall()).toMatchObject({
      file: 'tizen',
      args: ['install', '-n', 'MyApp.wgt', '-s', '192.168.0.5:26101', '--', '/work/MyApp/.buildResult'],
    });
    resolveExeca();
    await tizen.launchApp({ appId: 'abc.MyApp', serial: '192.168.0.5:26101' });
    expect(lastExecaCall()).toMatchObject({
      file: 'tizen',
      args: ['run', '-p', 'abc.MyApp', '-s', '192.168.0.5:26101'],
    });
    resolveExeca();
    await tizen.removeApp({ appId: 'abc.MyApp', serial: '192.168.0.5:26101' });
    expect(lastExecaCall()).toMatchObject({
      file: 'tizen',
      args: ['uninstall', '-p', 'abc.MyApp', '-s', '192.168.0.5:26101'],
    });
  });

  it('listInstalledApps runs pkgcmd through sdb -s and derives app ids', async () => {
    resolveExeca({ stdout: 'pkg_type [wgt]\tpkgid [abc]\tname [MyApp]\tversion [1.0.0]' });
    await expect(tizen.listInstalledApps('192.168.0.5:26101')).resolves.toEqual([
      { id: 'abc', name: 'MyApp', version: '1.0.0', appId: 'abc.MyApp' },
    ]);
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
});

describe('tizen emulators', () => {
  it('listEmulators parses em-cli list-vm', async () => {
    resolveExeca({ stdout: 'tv-6.0-x86\nT-samsung-5.5\n' });
    await expect(tizen.listEmulators()).resolves.toEqual([
      { name: 'tv-6.0-x86', type: '', api: '' },
      { name: 'T-samsung-5.5', type: '', api: '' },
    ]);
    expect(lastExecaCall()).toMatchObject({ file: 'em-cli', args: ['list-vm'] });
  });

  it('launchEmulator starts em-cli launch -n detached and resolves once spawned', async () => {
    execaMock.mockReturnValueOnce(fakeDetachedProcess());
    await expect(tizen.launchEmulator({ name: 'tv-6.0-x86' })).resolves.toBe('Emulator tv-6.0-x86 is starting');
    expect(lastExecaCall()).toEqual({
      file: 'em-cli',
      args: ['launch', '-n', 'tv-6.0-x86'],
      options: { detached: true, stdio: 'ignore', timeout: 0 },
    });
  });
});

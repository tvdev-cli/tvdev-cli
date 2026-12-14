import { execa } from 'execa';
import {
  parseSdbDevices,
  parseTizenTemplates,
  parseTizenApps,
  parseWgtFilename,
  parseEmulatorNames,
} from '../backend/parsers/tizen.js';
import {
  buildSdbDevicesArgs,
  buildSdbConnectArgs,
  buildSdbDisconnectArgs,
  buildSdbShellArgs,
  buildSdbPushArgs,
  buildSdbPullArgs,
  buildSdbLogArgs,
  buildTizenListTemplatesArgs,
  buildTizenCreateArgs,
  buildTizenBuildArgs,
  buildTizenPackageArgs,
  buildTizenInstallArgs,
  buildTizenRunArgs,
  buildTizenUninstallArgs,
  buildEmulatorListArgs,
  buildEmulatorLaunchArgs,
} from '../backend/commands/tizen.js';
import { INSTALL_HINTS } from '../platforms/installHints.js';
import { startDetached } from './detached.js';

export const BUILD_RESULT_DIR = '.buildResult';

export async function checkAvailable() {
  try {
    await execa('sdb', ['version'], { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

export async function listDevices() {
  const { stdout } = await execa('sdb', buildSdbDevicesArgs(), { timeout: 10000 });
  return parseSdbDevices(stdout);
}

export async function connectDevice(opts) {
  const { stdout } = await execa('sdb', buildSdbConnectArgs(opts), { timeout: 15000 });
  if (/failed|cannot|unable/i.test(stdout)) throw new Error(stdout.trim());
  return stdout;
}

export async function disconnectDevice(opts) {
  const { stdout } = await execa('sdb', buildSdbDisconnectArgs(opts), { timeout: 10000 });
  return stdout;
}

export async function listTemplates(opts) {
  const { stdout } = await execa('tizen', buildTizenListTemplatesArgs(opts), { timeout: 10000 });
  return parseTizenTemplates(stdout);
}

export async function generateApp(opts) {
  const { stdout } = await execa('tizen', buildTizenCreateArgs(opts), { timeout: 30000 });
  return stdout;
}

export async function buildApp(opts) {
  const { stdout, stderr } = await execa('tizen', buildTizenBuildArgs(opts), { timeout: 120000 });
  return (stdout || '') + (stderr || '');
}

export async function packageApp({ projectDir, cert }) {
  const buildResultDir = `${projectDir}/${BUILD_RESULT_DIR}`;
  const { stdout } = await execa('tizen', buildTizenPackageArgs({ projectDir: buildResultDir, cert }), {
    timeout: 60000,
  });
  return { output: stdout, pkgFile: parseWgtFilename(stdout, buildResultDir) };
}

export async function installApp(opts) {
  const { stdout } = await execa('tizen', buildTizenInstallArgs(opts), { timeout: 60000 });
  return stdout;
}

export async function listInstalledApps(serial) {
  const { stdout } = await execa('sdb', buildSdbShellArgs({ command: '0 pkgcmd -l', serial }), { timeout: 15000 });
  return parseTizenApps(stdout);
}

export async function launchApp(opts) {
  const { stdout } = await execa('tizen', buildTizenRunArgs(opts), { timeout: 15000 });
  return stdout;
}

export async function removeApp(opts) {
  const { stdout } = await execa('tizen', buildTizenUninstallArgs(opts), { timeout: 30000 });
  return stdout;
}

export async function pushFiles(opts) {
  const { stdout } = await execa('sdb', buildSdbPushArgs(opts), { timeout: 60000 });
  return stdout;
}

export async function pullFiles(opts) {
  const { stdout } = await execa('sdb', buildSdbPullArgs(opts), { timeout: 60000 });
  return stdout;
}

export async function runShellCommand(opts) {
  const { stdout, stderr } = await execa('sdb', buildSdbShellArgs(opts), { timeout: 30000 });
  return (stdout || '') + (stderr || '');
}

export function spawnLogStream(opts) {
  return execa('sdb', buildSdbLogArgs(opts), { timeout: 0 });
}

export async function listEmulators() {
  const { stdout } = await execa('em-cli', buildEmulatorListArgs(), { timeout: 15000 });
  return parseEmulatorNames(stdout);
}

export async function launchEmulator({ name }) {
  await startDetached('em-cli', buildEmulatorLaunchArgs({ name }));
  return `Emulator ${name} is starting`;
}

export const INSTALL_HINT = INSTALL_HINTS.tizen;

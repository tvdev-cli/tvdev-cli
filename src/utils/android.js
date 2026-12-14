import { execa } from 'execa';
import { parseEmulatorList, parseGradleOutput } from '../backend/parsers/android.js';
import { buildAvdListArgs, buildEmulatorArgs } from '../backend/commands/android.js';
import { INSTALL_HINTS } from '../platforms/installHints.js';
import { startDetached } from './detached.js';

export {
  checkAvailable,
  listDevices,
  connectDevice,
  disconnectDevice,
  installApp,
  launchApp,
  stopApp,
  listInstalledApps,
  listRunningApps,
  removeApp,
  spawnLogStream,
  runShellCommand,
  pushFiles,
  pullFiles,
  sendKeyEvent,
} from './adb.js';

export async function buildProject(opts) {
  const gradlew = opts.useWrapper ? './gradlew' : 'gradle';
  const { stdout, stderr } = await execa(gradlew, [opts.task ?? 'assembleDebug'], {
    cwd: opts.projectDir,
    timeout: 300000,
  });
  return parseGradleOutput((stdout || '') + (stderr || ''));
}

export async function listEmulators() {
  const { stdout } = await execa('emulator', buildAvdListArgs(), { timeout: 15000 });
  return parseEmulatorList(stdout);
}

export async function launchEmulator({ name }) {
  await startDetached('emulator', buildEmulatorArgs({ name }));
  return `Emulator ${name} is starting`;
}

export const INSTALL_HINT = INSTALL_HINTS.android;

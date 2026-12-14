import { execa } from 'execa';
import { parseAdbDevices, parseAdbPackages } from '../backend/parsers/android.js';
import { parseProcessNames, monkeyFoundNoActivity } from '../backend/parsers/adb.js';
import {
  buildAdbDevicesArgs,
  buildAdbConnectArgs,
  buildAdbDisconnectArgs,
  buildAdbInstallArgs,
  buildAdbLaunchArgs,
  buildAdbStopArgs,
  buildAdbListAppsArgs,
  buildAdbUninstallArgs,
  buildAdbLogcatArgs,
  buildAdbShellArgs,
  buildAdbPushArgs,
  buildAdbPullArgs,
  buildAdbMonkeyLaunchArgs,
  buildAdbProcessListArgs,
  buildAdbKeyEventArgs,
} from '../backend/commands/android.js';

export const LAUNCH_CATEGORIES = ['android.intent.category.LEANBACK_LAUNCHER', 'android.intent.category.LAUNCHER'];

export async function checkAvailable() {
  try {
    await execa('adb', ['version'], { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

export async function listDevices() {
  const { stdout } = await execa('adb', buildAdbDevicesArgs(), { timeout: 10000 });
  return parseAdbDevices(stdout);
}

export async function connectDevice(opts) {
  const { stdout } = await execa('adb', buildAdbConnectArgs(opts), { timeout: 15000 });
  if (/failed|cannot|unable/i.test(stdout)) throw new Error(stdout.trim());
  return stdout;
}

export async function disconnectDevice(opts) {
  const { stdout } = await execa('adb', buildAdbDisconnectArgs(opts), { timeout: 10000 });
  return stdout;
}

export async function installApp(opts) {
  const { stdout, stderr } = await execa('adb', buildAdbInstallArgs(opts), { timeout: 120000 });
  return (stdout || '') + (stderr || '');
}

export async function launchApp({ packageName, activity, serial }) {
  if (activity) {
    const { stdout } = await execa('adb', buildAdbLaunchArgs({ packageName, activity, serial }), { timeout: 15000 });
    if (/^Error/m.test(stdout)) throw new Error(stdout.trim());
    return stdout;
  }
  for (const category of LAUNCH_CATEGORIES) {
    const { stdout, stderr } = await execa('adb', buildAdbMonkeyLaunchArgs({ packageName, serial, category }), {
      timeout: 15000,
      reject: false,
    });
    const output = `${stdout ?? ''}\n${stderr ?? ''}`;
    if (!monkeyFoundNoActivity(output)) return `Launched ${packageName}`;
  }
  throw new Error(`No launchable activity found in ${packageName}`);
}

export async function stopApp(opts) {
  const { stdout } = await execa('adb', buildAdbStopArgs(opts), { timeout: 15000 });
  return stdout;
}

export async function listInstalledApps(serial) {
  const { stdout } = await execa('adb', buildAdbListAppsArgs({ serial }), { timeout: 15000 });
  return parseAdbPackages(stdout);
}

export async function listRunningApps(serial) {
  const { stdout } = await execa('adb', buildAdbProcessListArgs({ serial }), { timeout: 15000 });
  return parseProcessNames(stdout);
}

export async function removeApp(opts) {
  const { stdout } = await execa('adb', buildAdbUninstallArgs(opts), { timeout: 30000 });
  return stdout;
}

export function spawnLogStream(opts) {
  return execa('adb', buildAdbLogcatArgs(opts), { timeout: 0 });
}

export async function runShellCommand(opts) {
  const { stdout, stderr } = await execa('adb', buildAdbShellArgs(opts), { timeout: 30000 });
  return (stdout || '') + (stderr || '');
}

export async function pushFiles(opts) {
  const { stdout } = await execa('adb', buildAdbPushArgs(opts), { timeout: 60000 });
  return stdout;
}

export async function pullFiles(opts) {
  const { stdout } = await execa('adb', buildAdbPullArgs(opts), { timeout: 60000 });
  return stdout;
}

export async function sendKeyEvent({ keycode, serial }) {
  const { stdout } = await execa('adb', buildAdbKeyEventArgs({ keycode, serial }), { timeout: 5000 });
  return stdout;
}

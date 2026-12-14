import { sendKeyEvent } from './adb.js';
import { FIRE_TV_KEYCODES } from '../backend/commands/amazon.js';
import { INSTALL_HINTS } from '../platforms/installHints.js';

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
} from './adb.js';

export async function sendInput({ key, serial }) {
  const keycode = FIRE_TV_KEYCODES[key];
  if (!keycode) throw new Error(`Unknown Fire TV key: ${key}`);
  return sendKeyEvent({ keycode, serial });
}

export const INSTALL_HINT = INSTALL_HINTS.amazon;

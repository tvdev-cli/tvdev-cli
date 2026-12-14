// Amazon Fire TV — ADB + inputd-cli + LoggingCtl

export function buildAdbDevicesArgs() {
  return ['devices', '-l'];
}

export function buildAdbConnectArgs({ host, port = 5555 }) {
  return ['connect', `${host}:${port}`];
}

export function buildAdbDisconnectArgs({ host, port = 5555 }) {
  return ['disconnect', `${host}:${port}`];
}

export function buildAdbInstallArgs({ apkPath, serial, replace = true }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('install');
  if (replace) args.push('-r');
  args.push(apkPath);
  return args;
}

export function buildAdbLaunchArgs({ packageName, activity, serial }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('shell', 'am', 'start', '-n', `${packageName}/${activity}`);
  return args;
}

export function buildAdbStopArgs({ packageName, serial }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('shell', 'am', 'force-stop', packageName);
  return args;
}

export function buildAdbListAppsArgs({ serial, includeSystem = false }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('shell', 'pm', 'list', 'packages');
  if (!includeSystem) args.push('-3');
  return args;
}

export function buildAdbUninstallArgs({ packageName, serial }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('uninstall', packageName);
  return args;
}

export function buildAdbLogcatArgs({ serial, filter, clear = false }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('logcat');
  if (clear) args.push('-c');
  if (filter) args.push(filter);
  return args;
}

export function buildAdbShellArgs({ command, serial }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('shell');
  if (command) args.push(command);
  return args;
}

export function buildAdbPushArgs({ localPath, remotePath, serial }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('push', localPath, remotePath);
  return args;
}

export function buildAdbPullArgs({ remotePath, localPath, serial }) {
  const args = [];
  if (serial) args.push('-s', serial);
  args.push('pull', remotePath, localPath);
  return args;
}

export const FIRE_TV_KEYCODES = {
  KEY_HOME: 'KEYCODE_HOME',
  KEY_BACK: 'KEYCODE_BACK',
  KEY_MENU: 'KEYCODE_MENU',
  KEY_UP: 'KEYCODE_DPAD_UP',
  KEY_DOWN: 'KEYCODE_DPAD_DOWN',
  KEY_LEFT: 'KEYCODE_DPAD_LEFT',
  KEY_RIGHT: 'KEYCODE_DPAD_RIGHT',
  KEY_ENTER: 'KEYCODE_DPAD_CENTER',
  KEY_PLAY: 'KEYCODE_MEDIA_PLAY',
  KEY_PAUSE: 'KEYCODE_MEDIA_PAUSE',
  KEY_PLAYPAUSE: 'KEYCODE_MEDIA_PLAY_PAUSE',
  KEY_REWIND: 'KEYCODE_MEDIA_REWIND',
  KEY_FASTFORWARD: 'KEYCODE_MEDIA_FAST_FORWARD',
  KEY_VOLUMEUP: 'KEYCODE_VOLUME_UP',
  KEY_VOLUMEDOWN: 'KEYCODE_VOLUME_DOWN',
  KEY_MUTE: 'KEYCODE_VOLUME_MUTE',
  KEY_0: 'KEYCODE_0',
  KEY_1: 'KEYCODE_1',
  KEY_2: 'KEYCODE_2',
  KEY_3: 'KEYCODE_3',
  KEY_4: 'KEYCODE_4',
  KEY_5: 'KEYCODE_5',
  KEY_6: 'KEYCODE_6',
  KEY_7: 'KEYCODE_7',
  KEY_8: 'KEYCODE_8',
  KEY_9: 'KEYCODE_9',
};

export const FIRE_TV_KEYS = Object.keys(FIRE_TV_KEYCODES);

export const PLATFORM_API = {
  webos: [
    'checkAvailable', 'listDevices', 'addDevice', 'removeDevice', 'setDefaultDevice',
    'listTemplates', 'generateApp', 'packageApp', 'installApp', 'listInstalledApps',
    'removeApp', 'launchApp', 'closeApp', 'listRunningApps', 'pushFiles', 'pullFiles',
    'runShellCommand', 'spawnLogStream', 'getDeviceInfo', 'launchInspector',
  ],
  tizen: [
    'checkAvailable', 'listDevices', 'connectDevice', 'disconnectDevice',
    'listTemplates', 'generateApp', 'buildApp', 'packageApp', 'installApp',
    'listInstalledApps', 'launchApp', 'removeApp', 'pushFiles', 'pullFiles',
    'runShellCommand', 'spawnLogStream', 'launchEmulator',
  ],
  amazon: [
    'checkAvailable', 'listDevices', 'connectDevice', 'disconnectDevice',
    'installApp', 'launchApp', 'stopApp', 'listInstalledApps', 'removeApp',
    'spawnLogStream', 'runShellCommand', 'pushFiles', 'pullFiles',
    'sendInput', 'loggingCtl',
  ],
  android: [
    'checkAvailable', 'listDevices', 'connectDevice', 'disconnectDevice',
    'installApp', 'launchApp', 'stopApp', 'listInstalledApps', 'removeApp',
    'spawnLogStream', 'runShellCommand', 'pushFiles', 'pullFiles',
    'buildProject', 'listAvds', 'launchEmulator',
  ],
};

export const PLATFORM_SCREENS = {
  webos:   ['dashboard', 'devices', 'generate', 'deploy', 'apps', 'logs', 'transfer', 'shell', 'inspector'],
  tizen:   ['dashboard', 'devices', 'generate', 'deploy', 'apps', 'logs', 'transfer', 'shell', 'emulator'],
  amazon:  ['dashboard', 'devices', 'deploy', 'apps', 'input', 'logs', 'transfer', 'shell', 'inspector'],
  android: ['dashboard', 'devices', 'build', 'deploy', 'apps', 'logs', 'transfer', 'shell', 'emulator'],
};

const ALL_PLATFORMS = Object.keys(PLATFORM_API);
const ADB_PLATFORMS = ['amazon', 'android'];

function sameCallsFor(platforms, calls) {
  return Object.fromEntries(platforms.map(platform => [platform, { required: [], optional: [], ...calls }]));
}

export const SCREEN_CALLS = {
  dashboard: sameCallsFor(ALL_PLATFORMS, {
    required: ['checkAvailable', 'listDevices'],
    optional: ['listInstalledApps'],
  }),
  devices: {
    ...sameCallsFor(['webos'], { required: ['listDevices', 'addDevice', 'removeDevice', 'setDefaultDevice'] }),
    ...sameCallsFor(['tizen', ...ADB_PLATFORMS], { required: ['listDevices', 'connectDevice', 'disconnectDevice'] }),
  },
  generate: sameCallsFor(['webos', 'tizen'], { required: ['listTemplates', 'generateApp'] }),
  deploy: {
    ...sameCallsFor(['webos', 'tizen'], { required: ['packageApp', 'installApp', 'launchApp'] }),
    ...sameCallsFor(ADB_PLATFORMS, { required: ['installApp', 'launchApp'] }),
  },
  apps: {
    ...sameCallsFor(['webos'], {
      required: ['listInstalledApps', 'launchApp', 'closeApp', 'removeApp'],
      optional: ['listRunningApps'],
    }),
    ...sameCallsFor(['tizen'], {
      required: ['listInstalledApps', 'launchApp', 'removeApp'],
      optional: ['listRunningApps'],
    }),
    ...sameCallsFor(ADB_PLATFORMS, {
      required: ['listInstalledApps', 'launchApp', 'stopApp', 'removeApp'],
      optional: ['listRunningApps'],
    }),
  },
  logs: sameCallsFor(ALL_PLATFORMS, { required: ['spawnLogStream'] }),
  transfer: sameCallsFor(ALL_PLATFORMS, { required: ['pushFiles', 'pullFiles'] }),
  shell: sameCallsFor(ALL_PLATFORMS, { required: ['runShellCommand'] }),
  inspector: {
    ...sameCallsFor(['webos'], { required: ['listInstalledApps', 'launchInspector'] }),
    ...sameCallsFor(['tizen', ...ADB_PLATFORMS], { required: [] }),
  },
  build: {
    ...sameCallsFor(['android'], { required: ['buildProject'] }),
    ...sameCallsFor(['tizen'], { required: ['buildApp'] }),
  },
  emulator: sameCallsFor(['tizen', 'android'], { required: ['listAvds', 'launchEmulator'] }),
  input: sameCallsFor(['amazon'], { required: ['sendInput'] }),
};

export const KNOWN_CONTRACT_GAPS = [
  {
    platform: 'tizen',
    screen: 'emulator',
    call: 'listAvds',
    reason: 'Emulator.js calls utils.listAvds(), which src/utils/tizen.js does not export; the TypeError is swallowed and the screen always shows "No emulators found"',
  },
];

export function screenCallsFor(screen, platform) {
  return SCREEN_CALLS[screen]?.[platform] ?? null;
}

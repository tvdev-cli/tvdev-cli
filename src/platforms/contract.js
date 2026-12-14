export const PLATFORM_API = {
  webos: [
    'checkAvailable',
    'listDevices',
    'addDevice',
    'removeDevice',
    'setDefaultDevice',
    'listTemplates',
    'generateApp',
    'packageApp',
    'installApp',
    'listInstalledApps',
    'removeApp',
    'launchApp',
    'closeApp',
    'listRunningApps',
    'pushFiles',
    'pullFiles',
    'runShellCommand',
    'spawnLogStream',
    'getDeviceInfo',
    'spawnInspector',
  ],
  tizen: [
    'checkAvailable',
    'listDevices',
    'connectDevice',
    'disconnectDevice',
    'listTemplates',
    'generateApp',
    'buildApp',
    'packageApp',
    'installApp',
    'listInstalledApps',
    'launchApp',
    'removeApp',
    'pushFiles',
    'pullFiles',
    'runShellCommand',
    'spawnLogStream',
    'listEmulators',
    'launchEmulator',
  ],
  amazon: [
    'checkAvailable',
    'listDevices',
    'connectDevice',
    'disconnectDevice',
    'installApp',
    'launchApp',
    'stopApp',
    'listInstalledApps',
    'listRunningApps',
    'removeApp',
    'spawnLogStream',
    'runShellCommand',
    'pushFiles',
    'pullFiles',
    'sendInput',
  ],
  android: [
    'checkAvailable',
    'listDevices',
    'connectDevice',
    'disconnectDevice',
    'installApp',
    'launchApp',
    'stopApp',
    'listInstalledApps',
    'listRunningApps',
    'removeApp',
    'spawnLogStream',
    'runShellCommand',
    'pushFiles',
    'pullFiles',
    'sendKeyEvent',
    'buildProject',
    'listEmulators',
    'launchEmulator',
  ],
};

export const PLATFORM_SCREENS = {
  webos: ['dashboard', 'devices', 'generate', 'deploy', 'apps', 'logs', 'transfer', 'shell', 'inspector'],
  tizen: ['dashboard', 'devices', 'generate', 'build', 'deploy', 'apps', 'logs', 'transfer', 'shell', 'emulator'],
  amazon: ['dashboard', 'devices', 'deploy', 'apps', 'input', 'logs', 'transfer', 'shell', 'inspector'],
  android: ['dashboard', 'devices', 'build', 'deploy', 'apps', 'logs', 'transfer', 'shell', 'emulator'],
};

const ALL_PLATFORMS = Object.keys(PLATFORM_API);
const ADB_PLATFORMS = ['amazon', 'android'];

function sameCallsFor(platforms, calls) {
  return Object.fromEntries(platforms.map(platform => [platform, { required: [], optional: [], ...calls }]));
}

export const SCREEN_CALLS = {
  dashboard: sameCallsFor(ALL_PLATFORMS, { required: ['checkAvailable', 'listDevices', 'listInstalledApps'] }),
  devices: {
    ...sameCallsFor(['webos'], { required: ['listDevices', 'addDevice', 'removeDevice', 'setDefaultDevice'] }),
    ...sameCallsFor(['tizen', ...ADB_PLATFORMS], { required: ['listDevices', 'connectDevice', 'disconnectDevice'] }),
  },
  generate: sameCallsFor(['webos', 'tizen'], { required: ['listTemplates', 'generateApp'] }),
  deploy: {
    ...sameCallsFor(['webos'], { required: ['packageApp', 'installApp', 'launchApp'] }),
    ...sameCallsFor(['tizen'], { required: ['buildApp', 'packageApp', 'installApp', 'launchApp'] }),
    ...sameCallsFor(ADB_PLATFORMS, { required: ['installApp', 'launchApp'] }),
  },
  apps: {
    ...sameCallsFor(['webos'], {
      required: ['listInstalledApps', 'listRunningApps', 'launchApp', 'closeApp', 'removeApp'],
    }),
    ...sameCallsFor(['tizen'], { required: ['listInstalledApps', 'launchApp', 'removeApp'] }),
    ...sameCallsFor(ADB_PLATFORMS, {
      required: ['listInstalledApps', 'listRunningApps', 'launchApp', 'stopApp', 'removeApp'],
    }),
  },
  logs: sameCallsFor(ALL_PLATFORMS, { required: ['spawnLogStream'] }),
  transfer: sameCallsFor(ALL_PLATFORMS, { required: ['pushFiles', 'pullFiles'] }),
  shell: sameCallsFor(ALL_PLATFORMS, { required: ['runShellCommand'] }),
  inspector: {
    ...sameCallsFor(['webos'], { required: ['listInstalledApps', 'spawnInspector'] }),
    ...sameCallsFor(['tizen', ...ADB_PLATFORMS], { required: [] }),
  },
  build: {
    ...sameCallsFor(['android'], { required: ['buildProject'] }),
    ...sameCallsFor(['tizen'], { required: ['buildApp', 'packageApp'] }),
  },
  emulator: sameCallsFor(['tizen', 'android'], { required: ['listEmulators', 'launchEmulator'] }),
  input: sameCallsFor(['amazon'], { required: ['sendInput'] }),
};

export const KNOWN_CONTRACT_GAPS = [];

export function screenCallsFor(screen, platform) {
  return SCREEN_CALLS[screen]?.[platform] ?? null;
}

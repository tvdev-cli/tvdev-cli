import { describe, it, expect } from 'vitest';
import {
  parseRunningApps,
  parseTemplates,
  parseInstalledApps,
  parseDeviceTable,
} from '../../src/backend/parsers/webos.js';
import {
  parseSdbDevices,
  parseTizenTemplates,
  parseTizenApps,
  parseWgtFilename,
  parseSdbLog,
} from '../../src/backend/parsers/tizen.js';
import * as amazonParsers from '../../src/backend/parsers/amazon.js';
import * as androidParsers from '../../src/backend/parsers/android.js';

describe('webOS parsers with edge cases', () => {
  it('parseRunningApps drops the header and blank lines', () => {
    expect(parseRunningApps('Running apps:\n  com.webos.app.home \n\ncom.example.app\n')).toEqual([
      'com.webos.app.home',
      'com.example.app',
    ]);
  });

  it('parseRunningApps returns an empty list for empty output', () => {
    expect(parseRunningApps('')).toEqual([]);
  });

  it('parseTemplates splits name and description on two or more spaces', () => {
    expect(parseTemplates('webapp        Basic web app\njs_service  JS service')).toEqual([
      { name: 'webapp', description: 'Basic web app' },
      { name: 'js_service', description: 'JS service' },
    ]);
  });

  it('parseInstalledApps handles bare ids from ares-install --list', () => {
    expect(parseInstalledApps('com.a\r\ncom.b\n')).toEqual([
      { id: 'com.a', version: '', title: '' },
      { id: 'com.b', version: '', title: '' },
    ]);
  });

  it('parseDeviceTable skips the dashed separator line', () => {
    const out = 'name     host        port\n-------  ----------  ----\nmytv     10.0.0.2    9922';
    expect(parseDeviceTable(out)).toEqual([
      { name: 'mytv', host: '10.0.0.2', port: '9922', username: 'root', default: false },
    ]);
  });
});

describe('Tizen parsers with edge cases', () => {
  it('parseSdbDevices keeps the serial as name when the model column is missing', () => {
    expect(parseSdbDevices('List of devices attached\nemulator-26101 device')).toEqual([
      {
        name: 'emulator-26101',
        serial: 'emulator-26101',
        host: 'emulator-26101',
        port: '26101',
        status: 'device',
        default: false,
      },
    ]);
  });

  it('parseTizenTemplates reads numbered and bare template names and skips headers', () => {
    expect(
      parseTizenTemplates('Available templates:\n 1. WebBasicapp  Basic\n2.   BasicEmptyProject\nnot a template line'),
    ).toEqual([
      { name: 'WebBasicapp', description: 'Basic' },
      { name: 'BasicEmptyProject', description: '' },
    ]);
  });

  it('parseTizenApps reads the bracket format of pkgcmd -l and derives the app id', () => {
    const out = 'pkg_type [wgt]\tpkgid [0ifISz74ep]\tname [BasicProject]\tversion [1.0.0]';
    expect(parseTizenApps(out)).toEqual([
      { id: '0ifISz74ep', name: 'BasicProject', version: '1.0.0', appId: '0ifISz74ep.BasicProject' },
    ]);
  });

  it('parseTizenApps also reads the colon format and falls back to the pkgid', () => {
    const out = 'pkg_type [wgt] pkgid : abc.MyApp version : 1.0.1\npkg_type [tpk] pkgid : org.tizen.x';
    expect(parseTizenApps(out)).toEqual([
      { id: 'abc.MyApp', name: '', version: '1.0.1', appId: 'abc.MyApp' },
      { id: 'org.tizen.x', name: '', version: '', appId: 'org.tizen.x' },
    ]);
  });

  it('parseWgtFilename joins the output dir and returns null without a match', () => {
    expect(parseWgtFilename('Package File Location: /w/MyApp.wgt', '/w')).toBe('/w/MyApp.wgt');
    expect(parseWgtFilename('nothing', '/w')).toBeNull();
  });

  it('parseSdbLog classifies dlog levels', () => {
    expect(parseSdbLog('E/TAG( 123): boom').level).toBe('error');
    expect(parseSdbLog('W/TAG( 123): careful').level).toBe('warning');
    expect(parseSdbLog('D/TAG( 123): trace').level).toBe('debug');
    expect(parseSdbLog('I/TAG( 123): hello').level).toBe('info');
  });
});

for (const [platform, parsers] of Object.entries({ amazon: amazonParsers, android: androidParsers })) {
  describe(`${platform} adb parsers with edge cases`, () => {
    it('parseAdbDevices drops unauthorized and offline devices', () => {
      const out = 'List of devices attached\nA1 unauthorized usb:1-1\nB2 offline\nC3 device usb:1-2 model:AFTSSS';
      expect(parsers.parseAdbDevices(out).map(device => device.serial)).toEqual(['C3']);
    });

    it('parseAdbDevices uses the serial as host and 5555 as port for USB devices', () => {
      const [device] = parsers.parseAdbDevices('C3 device usb:1-2 model:Fire_TV_Stick');
      expect(device).toMatchObject({ serial: 'C3', host: 'C3', port: '5555', name: 'Fire TV Stick' });
    });

    it('parseAdbDevices returns an empty list for empty output', () => {
      expect(parsers.parseAdbDevices('List of devices attached\n\n')).toEqual([]);
    });

    it('parseAdbPackages ignores lines without the package: prefix', () => {
      expect(parsers.parseAdbPackages('WARNING: linker\npackage:com.a\n')).toEqual([{ id: 'com.a', version: '' }]);
    });

    it('parseLogcat reads threadtime lines and falls back to info', () => {
      expect(parsers.parseLogcat('12-14 10:00:00.123  1234  5678 E ActivityManager: ANR in com.a')).toEqual({
        line: '12-14 10:00:00.123  1234  5678 E ActivityManager: ANR in com.a',
        ts: '12-14 10:00:00.123',
        level: 'error',
        tag: 'ActivityManager',
        msg: 'ANR in com.a',
      });
      expect(parsers.parseLogcat('--------- beginning of main')).toEqual({
        line: '--------- beginning of main',
        level: 'info',
        tag: '',
        msg: '--------- beginning of main',
      });
    });
  });
}

describe('android parsers with edge cases', () => {
  it('parseAdbDevices falls back to product when there is no model', () => {
    const [device] = androidParsers.parseAdbDevices('emulator-5554 device product:sdk_google_atv');
    expect(device.name).toBe('sdk_google_atv');
  });

  it('parseAvdList reads several AVDs', () => {
    const out = [
      'Available Android Virtual Devices:',
      '    Name: TV_1080p',
      '    Type: android-tv',
      '    API level: 33',
      '---------',
      '    Name: TV_4K',
    ].join('\n');
    expect(androidParsers.parseAvdList(out)).toEqual([
      { name: 'TV_1080p', type: 'android-tv', api: '33' },
      { name: 'TV_4K', type: '', api: '' },
    ]);
  });

  it('parseGradleOutput reports neither success nor failure for unrelated output', () => {
    expect(androidParsers.parseGradleOutput('Daemon will be stopped')).toEqual({
      success: false,
      failed: false,
      apkPath: null,
    });
  });
});

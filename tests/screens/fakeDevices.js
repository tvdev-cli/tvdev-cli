import { EventEmitter } from 'node:events';

const OUTPUTS = [
  [
    /^ares-setup-device --list/,
    'name deviceinfo connection profile\nlivingroom (default)  prisoner@10.0.0.2:9922  ssh  tv',
  ],
  [/^ares-install --list/, 'com.example.app\ncom.webos.app.home'],
  [/^ares-launch --running/, 'com.example.app'],
  [/^ares-generate --list/, 'basic          Web App          -  (default) basic web app for webOS TV'],
  [/^sdb devices/, 'List of devices attached\n192.168.0.5:26101     device     QE55Q80A'],
  [/pkgcmd -l/, 'pkg_type [wgt]\tpkgid [abc]\tname [MyApp]\tversion [1.0.0]'],
  [/^tizen list web-project/, 'BasicEmptyProject'],
  [/^em-cli list-vm/, 'tv-6.0'],
  [/^adb devices/, 'List of devices attached\n192.168.0.20:5555 device product:mantis model:AFTMM device:mantis'],
  [/pm list packages/, 'package:com.example.tv'],
  [/ps -A/, 'NAME\ncom.example.tv'],
  [/^emulator -list-avds/, 'TV_API_34'],
];

export function createStreamProcess() {
  const stdout = new EventEmitter();
  const stderr = new EventEmitter();
  const all = new EventEmitter();
  const settled = new Promise(() => {});
  return Object.assign(settled, { stdout, stderr, all, kill: () => {}, once: () => {}, unref: () => {} });
}

export function fakeExeca(file, args = []) {
  const command = [file, ...args].join(' ');
  if (/^(ares-log|ares-inspect)/.test(command) || /\b(logcat|dlog)\b/.test(command)) return createStreamProcess();
  const match = OUTPUTS.find(([pattern]) => pattern.test(command));
  return Promise.resolve({ stdout: match ? match[1] : '', stderr: '' });
}

export function missingToolExeca(file, args = []) {
  const error = Object.assign(new Error(`spawn ${file} ENOENT`), {
    code: 'ENOENT',
    command: [file, ...args].join(' '),
  });
  return Promise.reject(error);
}

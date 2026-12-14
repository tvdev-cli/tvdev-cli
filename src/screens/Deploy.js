import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import Loader from '../components/Loader.js';
import ErrorBox from '../components/ErrorBox.js';
import { ICONS, PLATFORM_META } from '../theme.js';
import { PLATFORM_UTILS } from '../platforms/index.js';
import { deviceIdOf, deviceLabelOf } from '../platforms/device.js';
import { describeCommandError } from '../platforms/errors.js';
import { resolveDeployAppId } from '../platforms/appId.js';

const STEPS = { INPUT: 0, PACKAGING: 1, CONFIRM_INSTALL: 2, INSTALLING: 3, CONFIRM_LAUNCH: 4, DONE: 5 };

const FIELDS = {
  webos: [
    { id: 'source', label: 'App Source Directory', placeholder: './myapp' },
    { id: 'outDir', label: 'Output Directory', placeholder: './dist' },
  ],
  tizen: [
    { id: 'source', label: 'Project Directory', placeholder: './MyTizenApp' },
    { id: 'cert', label: 'Certificate Profile', placeholder: '(active profile)' },
  ],
  adb: [
    { id: 'source', label: 'APK File Path', placeholder: './app.apk' },
    { id: 'packageName', label: 'Package (to launch)', placeholder: 'com.example.app' },
  ],
};

const INITIAL_FORM = { source: '', outDir: './dist', cert: '', packageName: '' };

function fieldsFor(platform) {
  return FIELDS[platform] ?? FIELDS.adb;
}

function getInstallLabel(platform) {
  if (platform === 'webos' || platform === 'tizen') return 'Package & Install';
  return 'Install APK';
}

export default function Deploy({ focused, currentDevice, platform }) {
  const meta = PLATFORM_META[platform];
  const utils = PLATFORM_UTILS[platform];
  const device = deviceIdOf(currentDevice);
  const fields = fieldsFor(platform);

  const [step, setStep] = useState(STEPS.INPUT);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldIndex, setFieldIndex] = useState(0);
  const [pkgFile, setPkgFile] = useState('');
  const [appId, setAppId] = useState(null);
  const [output, setOutput] = useState([]);
  const [error, setError] = useState(null);

  const addOutput = (msg, ok = true) => setOutput(o => [...o, { msg, ok }]);
  const fail = e => setError(describeCommandError(e, platform));

  const runPackaging = async () => {
    setStep(STEPS.PACKAGING);
    setError(null);
    try {
      if (platform === 'webos') {
        const { output: out, pkgFile: file } = await utils.packageApp({ appDir: form.source, outDir: form.outDir });
        addOutput(out || `Packaged to ${form.outDir}`);
        if (!file) throw new Error('ares-package did not report the .ipk file name');
        setPkgFile(file);
      } else if (platform === 'tizen') {
        addOutput((await utils.buildApp({ projectDir: form.source })) || 'Build complete');
        const { output: out, pkgFile: file } = await utils.packageApp({
          projectDir: form.source,
          cert: form.cert || undefined,
        });
        addOutput(out || 'Packaged');
        if (!file) throw new Error('tizen package did not report the .wgt file name');
        setPkgFile(file);
      } else {
        setPkgFile(form.source);
      }
      setAppId(await resolveDeployAppId({ platform, sourcePath: form.source, packageName: form.packageName }));
      setStep(STEPS.CONFIRM_INSTALL);
    } catch (e) {
      fail(e);
      setStep(STEPS.INPUT);
    }
  };

  const runInstall = async () => {
    setStep(STEPS.INSTALLING);
    setError(null);
    try {
      let out;
      if (platform === 'webos') {
        out = await utils.installApp({ ipkPath: pkgFile, device });
      } else if (platform === 'tizen') {
        out = await utils.installApp({ wgtPath: pkgFile, serial: device });
      } else {
        out = await utils.installApp({ apkPath: pkgFile, serial: device });
      }
      addOutput(out || 'Installed successfully');
      if (appId) {
        setStep(STEPS.CONFIRM_LAUNCH);
      } else {
        addOutput('Launch skipped: enter the package name to launch after install', false);
        setStep(STEPS.DONE);
      }
    } catch (e) {
      fail(e);
      setStep(STEPS.CONFIRM_INSTALL);
    }
  };

  const runLaunch = async () => {
    try {
      let out;
      if (platform === 'webos') {
        out = await utils.launchApp({ appId, device });
      } else if (platform === 'tizen') {
        out = await utils.launchApp({ appId, serial: device });
      } else {
        out = await utils.launchApp({ packageName: appId, serial: device });
      }
      addOutput(out || `Launched ${appId}`);
    } catch (e) {
      addOutput(describeCommandError(e, platform), false);
    }
    setStep(STEPS.DONE);
  };

  const reset = () => {
    setStep(STEPS.INPUT);
    setOutput([]);
    setError(null);
    setPkgFile('');
    setAppId(null);
    setFieldIndex(0);
  };

  useInput(
    async (input, key) => {
      if (!focused) return;

      if (step === STEPS.INPUT) {
        if (key.upArrow) setFieldIndex(i => Math.max(0, i - 1));
        if (key.tab || key.downArrow) setFieldIndex(i => Math.min(fields.length - 1, i + 1));
        if (key.return) {
          if (fieldIndex < fields.length - 1) {
            setFieldIndex(fieldIndex + 1);
            return;
          }
          if (!form.source.trim()) {
            setError(`${fields[0].label} is required`);
            setFieldIndex(0);
            return;
          }
          await runPackaging();
        }
        return;
      }
      if (step === STEPS.CONFIRM_INSTALL) {
        if (input === 'y' || key.return) await runInstall();
        if (input === 'n') setStep(STEPS.DONE);
        return;
      }
      if (step === STEPS.CONFIRM_LAUNCH) {
        if (input === 'y' || key.return) await runLaunch();
        if (input === 'n') setStep(STEPS.DONE);
        return;
      }
      if (step === STEPS.DONE && (input === 'r' || key.return)) reset();
    },
    { isActive: focused },
  );

  const isLoading = step === STEPS.PACKAGING || step === STEPS.INSTALLING;

  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <Text bold color={meta.color}>
        {ICONS.package}
        {'  '}
        {getInstallLabel(platform)}
      </Text>
      {device && (
        <Text color="gray">
          Device: <Text color="green">{deviceLabelOf(currentDevice)}</Text>
        </Text>
      )}
      {!device && (
        <Text color="yellow">
          {ICONS.warn}
          {'  No device selected — go to Devices screen first'}
        </Text>
      )}

      <ErrorBox message={error} />

      {isLoading && <Loader label={step === STEPS.PACKAGING ? 'Packaging...' : 'Installing...'} color={meta.color} />}

      {step === STEPS.INPUT && (
        <Box flexDirection="column" borderStyle="round" borderColor={meta.color} paddingX={2} paddingY={1} gap={1}>
          {fields.map((field, index) => (
            <Box key={field.id}>
              <Text color={fieldIndex === index ? meta.color : 'gray'}>{field.label.padEnd(22)}</Text>
              {fieldIndex === index ? (
                <TextInput
                  value={form[field.id]}
                  onChange={value => setForm(f => ({ ...f, [field.id]: value }))}
                  placeholder={field.placeholder}
                />
              ) : (
                <Text color="white">{form[field.id]}</Text>
              )}
            </Box>
          ))}
          <Text dimColor>{'Tab/↓ next  ↑ back  ⏎ on the last field to continue'}</Text>
        </Box>
      )}

      {step === STEPS.CONFIRM_INSTALL && (
        <Box flexDirection="column" borderStyle="round" borderColor="yellow" paddingX={2} paddingY={1} gap={1}>
          <Text bold color="yellow">
            Install package?
          </Text>
          <Text color="gray">
            File: <Text color="white">{pkgFile}</Text>
          </Text>
          {appId && (
            <Text color="gray">
              App ID: <Text color="white">{appId}</Text>
            </Text>
          )}
          <Text color="gray">
            Device: <Text color={device ? 'green' : 'red'}>{device ? deviceLabelOf(currentDevice) : 'none'}</Text>
          </Text>
          <Text color="yellow">{'[y] Install  [n] Skip'}</Text>
        </Box>
      )}

      {step === STEPS.CONFIRM_LAUNCH && (
        <Box flexDirection="column" borderStyle="round" borderColor={meta.color} paddingX={2} paddingY={1} gap={1}>
          <Text bold color={meta.color}>
            Launch {appId}?
          </Text>
          <Text color="yellow">{'[y] Launch  [n] Skip'}</Text>
        </Box>
      )}

      {output.length > 0 && (
        <Box flexDirection="column" borderStyle="round" borderColor="gray" paddingX={1}>
          <Text bold color="gray">
            Output
          </Text>
          {output.map((o, i) => (
            <Text key={i} color={o.ok ? 'green' : 'red'} wrap="wrap">
              {o.ok ? ICONS.check : ICONS.cross}
              {'  '}
              {o.msg}
            </Text>
          ))}
        </Box>
      )}

      {step === STEPS.DONE && (
        <Box>
          <Text bold color="green">
            {ICONS.check}
            {'  Done!  '}
          </Text>
          <Text dimColor>⏎ or [r] restart</Text>
        </Box>
      )}
    </Box>
  );
}

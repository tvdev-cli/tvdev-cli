import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Box, Text, useInput } from 'ink';
import Loader from '../components/Loader.js';
import ErrorBox from '../components/ErrorBox.js';
import { ICONS, PLATFORM_META } from '../theme.js';
import * as webos from '../utils/webos.js';
import { extractInspectorUrl } from '../backend/parsers/webos.js';
import { deviceIdOf, deviceLabelOf } from '../platforms/device.js';
import { describeCommandError } from '../platforms/errors.js';

export default function Inspector({ focused, currentDevice, platform }) {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(0);
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);
  const inspectorRef = useRef(null);

  const meta = PLATFORM_META[platform];
  const device = deviceIdOf(currentDevice);

  const load = useCallback(async () => {
    if (!device || platform !== 'webos') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setApps(await webos.listInstalledApps(device));
    } catch (e) {
      setError(describeCommandError(e, platform));
    }
    setLoading(false);
  }, [device, platform]);

  useEffect(() => {
    load();
  }, [device, platform]);

  function stopInspector() {
    inspectorRef.current?.kill();
    inspectorRef.current = null;
    setSession(null);
  }

  useEffect(
    () => () => {
      inspectorRef.current?.kill();
      inspectorRef.current = null;
    },
    [],
  );

  function startInspector(appId) {
    stopInspector();
    setError(null);
    const subprocess = webos.spawnInspector({ appId, device });
    inspectorRef.current = subprocess;
    setSession({ appId, url: null, output: '' });
    subprocess.all?.on('data', chunk => {
      setSession(current => {
        if (!current || inspectorRef.current !== subprocess) return current;
        const output = current.output + chunk.toString();
        return { ...current, output, url: current.url ?? extractInspectorUrl(output) };
      });
    });
    subprocess.catch(e => {
      if (inspectorRef.current !== subprocess) return;
      inspectorRef.current = null;
      setSession(null);
      if (!e.isTerminated) setError(describeCommandError(e, platform));
    });
  }

  useInput(
    (input, key) => {
      if (!focused || platform !== 'webos') return;
      if (key.upArrow) setCursor(c => Math.max(0, c - 1));
      if (key.downArrow) setCursor(c => Math.min(apps.length - 1, c + 1));
      if (input === 'r') {
        setError(null);
        load();
      }
      if (input === 's') stopInspector();
      if (key.return && apps[cursor]) startInspector(apps[cursor].id);
    },
    { isActive: focused },
  );

  if (!device) {
    return (
      <Box flexDirection="column" padding={2}>
        <Text color="yellow">
          {ICONS.warn}
          {'  No device selected.'}
        </Text>
      </Box>
    );
  }

  if (platform !== 'webos') {
    const debugInfo = {
      amazon: [
        'Enable ADB debugging in Fire TV Settings → My Fire TV → Developer Options',
        'Use Chrome DevTools via: adb forward tcp:9222 localabstract:chrome_devtools_remote',
        'Open chrome://inspect in Chrome to see connected targets',
      ],
      tizen: [
        'Enable Developer Mode in Tizen Settings → General → System Manager',
        'Use Remote Web Inspector via Tizen Studio Tools → Device Manager',
        'Connect via Chrome DevTools with sdb forward',
      ],
      android: [
        'Enable USB Debugging in Developer Options',
        'Use Android Studio Profiler or Chrome DevTools',
        'adb shell am start --enable-debugging for debug builds',
        'chrome://inspect works for WebView-based apps',
      ],
    };

    return (
      <Box flexDirection="column" padding={1} gap={1}>
        <Text bold color={meta.color}>
          {ICONS.debug}
          {'  Debug Info  '}
          <Text color="gray">[{meta.label}]</Text>
        </Text>
        <Box flexDirection="column" borderStyle="round" borderColor={meta.color} paddingX={2} paddingY={1} gap={1}>
          <Text bold>Setup Steps</Text>
          {(debugInfo[platform] ?? []).map((line, i) => (
            <Box key={i}>
              <Text color={meta.color}>{ICONS.arrow} </Text>
              <Text color="white" wrap="wrap">
                {line}
              </Text>
            </Box>
          ))}
        </Box>
        <Box borderStyle="round" borderColor="gray" paddingX={2} paddingY={1}>
          <Text dimColor>
            {ICONS.info}
            {'  For '}
            {meta.label} debugging, use the platform's native tools alongside tvdev.
          </Text>
        </Box>
      </Box>
    );
  }

  if (loading)
    return (
      <Box padding={2}>
        <Loader label="Loading apps..." color={meta.color} />
      </Box>
    );

  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <Text bold color={meta.color}>
        {ICONS.debug}
        {'  Web Inspector  '}
        <Text color="gray">[{deviceLabelOf(currentDevice)}]</Text>
      </Text>
      <Text color="gray">Select an app to open the Web Inspector (ares-inspect).</Text>

      {session && (
        <Box flexDirection="column" borderStyle="round" borderColor="green" paddingX={2} paddingY={1}>
          <Text bold color="green">
            {ICONS.check}
            {'  Inspector running for '}
            {session.appId}
          </Text>
          {session.url ? (
            <Text color="white">Open in your browser: {session.url}</Text>
          ) : (
            <Loader label="Waiting for the inspector URL..." color={meta.color} />
          )}
          <Text dimColor>[s] stop inspector</Text>
        </Box>
      )}
      <ErrorBox message={error} />

      <Box flexDirection="column" borderStyle="round" borderColor={meta.color} paddingX={1} paddingY={1}>
        <Text bold>Installed Apps</Text>
        {apps.length === 0 && <Text color="gray">{'  No apps found on device.'}</Text>}
        {apps.map((app, i) => (
          <Box key={app.id}>
            <Text bold={focused && i === cursor} color={focused && i === cursor ? meta.color : 'white'}>
              {focused && i === cursor ? '▶ ' : '  '}
              {app.id}
              {app.version && (
                <Text dimColor>
                  {'  v'}
                  {app.version}
                </Text>
              )}
            </Text>
          </Box>
        ))}
      </Box>

      <Text dimColor>{'↑↓ select  ⏎ start inspector  [s] stop  [r] refresh'}</Text>
    </Box>
  );
}

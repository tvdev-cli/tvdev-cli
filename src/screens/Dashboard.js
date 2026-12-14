import React, { useState, useEffect } from 'react';
import { Box, Text, useInput } from 'ink';
import Loader from '../components/Loader.js';
import ErrorBox from '../components/ErrorBox.js';
import { ICONS, PLATFORM_META, NAV_ITEMS } from '../theme.js';
import { PLATFORM_UTILS } from '../platforms/index.js';
import { deviceIdOf, deviceKeyOf, deviceLabelOf } from '../platforms/device.js';
import { describeCommandError } from '../platforms/errors.js';

export default function Dashboard({ focused, currentDevice, platform, onDeviceChange, onNavigate }) {
  const [devices, setDevices] = useState([]);
  const [apps, setApps] = useState([]);
  const [cliOk, setCliOk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuIdx, setMenuIdx] = useState(0);
  const [error, setError] = useState(null);

  const meta = PLATFORM_META[platform];
  const utils = PLATFORM_UTILS[platform];
  const navItems = NAV_ITEMS[platform];

  const quickActions = navItems
    .filter(n => n.id !== 'dashboard')
    .slice(0, 6)
    .map((n, i) => ({
      key: String(i + 1),
      label: n.label,
      screen: n.id,
      icon: n.icon,
    }));

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      const ok = await utils.checkAvailable();
      if (!active) return;
      setCliOk(ok);
      if (ok) {
        try {
          const devs = await utils.listDevices();
          if (!active) return;
          setDevices(devs);
          const selected = currentDevice ?? devs.find(d => d.default) ?? devs[0];
          if (selected && !currentDevice) onDeviceChange(selected);
          if (selected) {
            const installed = await utils.listInstalledApps(deviceIdOf(selected));
            if (active) setApps(installed);
          }
        } catch (e) {
          if (active) setError(describeCommandError(e, platform));
        }
      }
      if (active) setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [platform]);

  useInput(
    (input, key) => {
      if (!focused) return;
      if (key.upArrow) setMenuIdx(i => Math.max(0, i - 1));
      if (key.downArrow) setMenuIdx(i => Math.min(quickActions.length - 1, i + 1));
      if (key.return) onNavigate(quickActions[menuIdx].screen);
      const action = quickActions.find(a => a.key === input);
      if (action) onNavigate(action.screen);
    },
    { isActive: focused },
  );

  if (loading) {
    return (
      <Box flexDirection="column" padding={2}>
        <Loader label={`Loading ${meta.label} info...`} color={meta.color} />
      </Box>
    );
  }

  return (
    <Box flexDirection="column" padding={1} gap={1}>
      {!cliOk && <Text color="gray">Device list unavailable until the platform tools are installed.</Text>}
      <ErrorBox message={error} />

      <Box gap={2}>
        <Box flexDirection="column" borderStyle="round" borderColor={meta.color} paddingX={1} paddingY={0} width={34}>
          <Text bold color={meta.color}>
            {meta.icon}
            {'  Devices'}
          </Text>
          <Box flexDirection="column" marginTop={1}>
            {devices.length === 0 && <Text color="gray">{'  No devices found'}</Text>}
            {devices.map((d, i) => (
              <Box key={deviceKeyOf(d, i)}>
                <Text color={d.default ? 'green' : 'gray'}>
                  {d.default ? ICONS.connected : ICONS.disconnected} <Text bold={d.default}>{deviceLabelOf(d)}</Text>
                  {d.host && (
                    <Text dimColor>
                      {'  '}
                      {d.host}
                      {d.port ? `:${d.port}` : ''}
                    </Text>
                  )}
                </Text>
              </Box>
            ))}
          </Box>
        </Box>

        <Box flexDirection="column" borderStyle="round" borderColor="magenta" paddingX={1} paddingY={0} width={40}>
          <Text bold color="magenta">
            {ICONS.apps}
            {'  Installed Apps'}
            {currentDevice && (
              <Text dimColor>
                {'  ['}
                {deviceLabelOf(currentDevice)}]
              </Text>
            )}
          </Text>
          <Box flexDirection="column" marginTop={1}>
            {apps.length === 0 && <Text color="gray">{'  No apps / select a device first'}</Text>}
            {apps.slice(0, 8).map(app => (
              <Box key={app.id}>
                <Text color="white">{ICONS.arrow} </Text>
                <Text>{app.id}</Text>
                {app.version && (
                  <Text dimColor>
                    {'  v'}
                    {app.version}
                  </Text>
                )}
              </Box>
            ))}
            {apps.length > 8 && (
              <Text dimColor>
                {'  ... +'}
                {apps.length - 8} more
              </Text>
            )}
          </Box>
        </Box>
      </Box>

      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={focused ? meta.color : 'gray'}
        paddingX={1}
        paddingY={0}
      >
        <Text bold color={focused ? meta.color : 'gray'}>
          Quick Actions
        </Text>
        <Box flexDirection="column" marginTop={1}>
          {quickActions.map((a, i) => (
            <Box key={a.screen}>
              <Text bold={focused && i === menuIdx} color={focused && i === menuIdx ? meta.color : 'white'}>
                {focused && i === menuIdx ? '▶ ' : '  '}
                <Text dimColor>[{a.key}]</Text>
                {'  '}
                {a.icon} {a.label}
              </Text>
            </Box>
          ))}
        </Box>
        {focused && <Text dimColor>{'↑↓ navigate  ⏎ open  or press shortcut key'}</Text>}
      </Box>
    </Box>
  );
}

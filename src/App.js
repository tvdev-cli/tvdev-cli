import React, { useState } from 'react';
import { Box, useInput, useApp } from 'ink';
import Header        from './components/Header.js';
import Sidebar       from './components/Sidebar.js';
import StatusBar     from './components/StatusBar.js';
import PlatformPicker from './components/PlatformPicker.js';
import Dashboard     from './screens/Dashboard.js';
import Devices       from './screens/Devices.js';
import Generate      from './screens/Generate.js';
import Deploy        from './screens/Deploy.js';
import Apps          from './screens/Apps.js';
import Logs          from './screens/Logs.js';
import Transfer      from './screens/Transfer.js';
import Shell         from './screens/Shell.js';
import Inspector     from './screens/Inspector.js';
import Build         from './screens/Build.js';
import Emulator      from './screens/Emulator.js';
import InputSim      from './screens/InputSim.js';
import ToolStatus     from './components/ToolStatus.js';
import { NAV_ITEMS } from './theme.js';
import { resolveGlobalKey, GLOBAL_ACTIONS } from './navigation/globalKeys.js';
import { useToolAvailability } from './hooks/useToolAvailability.js';

const SCREENS = {
  dashboard: Dashboard,
  devices:   Devices,
  generate:  Generate,
  deploy:    Deploy,
  apps:      Apps,
  logs:      Logs,
  transfer:  Transfer,
  shell:     Shell,
  inspector: Inspector,
  build:     Build,
  emulator:  Emulator,
  input:     InputSim,
};

export default function App() {
  const { exit } = useApp();
  const [platform,       setPlatform]       = useState(null);
  const [menuIndex,      setMenuIndex]      = useState(0);
  const [currentScreen,  setCurrentScreen]  = useState('dashboard');
  const [sidebarFocused, setSidebarFocused] = useState(true);
  const [currentDevice,  setCurrentDevice]  = useState(null);

  const navItems = platform ? NAV_ITEMS[platform] : [];
  const toolAvailable = useToolAvailability(platform);

  function resetPlatform() {
    setPlatform(null);
    setCurrentDevice(null);
    setMenuIndex(0);
    setCurrentScreen('dashboard');
    setSidebarFocused(true);
  }

  useInput((input, key) => {
    if (!platform) return;
    const action = resolveGlobalKey({ input, key, sidebarFocused });
    if (action === GLOBAL_ACTIONS.EXIT) exit();
    if (action === GLOBAL_ACTIONS.FOCUS_SIDEBAR) setSidebarFocused(true);
    if (action === GLOBAL_ACTIONS.SWITCH_PLATFORM) resetPlatform();
    if (action === GLOBAL_ACTIONS.MOVE_UP) setMenuIndex(i => Math.max(0, i - 1));
    if (action === GLOBAL_ACTIONS.MOVE_DOWN) setMenuIndex(i => Math.min(navItems.length - 1, i + 1));
    if (action === GLOBAL_ACTIONS.OPEN_SCREEN) {
      setCurrentScreen(navItems[menuIndex].id);
      setSidebarFocused(false);
    }
  });

  if (!platform) {
    return (
      <PlatformPicker
        onSelect={(p) => {
          setPlatform(p);
          setCurrentScreen('dashboard');
          setMenuIndex(0);
          setCurrentDevice(null);
        }}
      />
    );
  }

  const ScreenComponent = SCREENS[currentScreen] || Dashboard;
  const cols = process.stdout.columns || 80;

  return (
    <Box flexDirection="column" width={cols}>
      <Header currentDevice={currentDevice} platform={platform} onChangePlatform={resetPlatform} />
      <ToolStatus platform={platform} available={toolAvailable} />

      <Box>
        <Sidebar
          menuIndex={menuIndex}
          currentScreen={currentScreen}
          focused={sidebarFocused}
          platform={platform}
        />
        <Box flexGrow={1} flexDirection="column">
          <ScreenComponent
            focused={!sidebarFocused}
            currentDevice={currentDevice}
            platform={platform}
            onDeviceChange={setCurrentDevice}
            onNavigate={(screen) => {
              const idx = navItems.findIndex(m => m.id === screen);
              if (idx >= 0) setMenuIndex(idx);
              setCurrentScreen(screen);
              setSidebarFocused(false);
            }}
          />
        </Box>
      </Box>

      <StatusBar sidebarFocused={sidebarFocused} platform={platform} />
    </Box>
  );
}

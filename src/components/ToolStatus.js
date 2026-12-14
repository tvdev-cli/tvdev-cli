import React from 'react';
import { Box, Text } from 'ink';
import { ICONS } from '../theme.js';
import { INSTALL_HINTS } from '../platforms/installHints.js';

const TOOL_NAMES = {
  webos: 'ares-cli',
  tizen: 'sdb (Tizen Studio)',
  amazon: 'adb',
  android: 'adb',
};

export default function ToolStatus({ platform, available }) {
  if (available !== false) return null;
  return (
    <Box borderStyle="round" borderColor="red" paddingX={2} flexDirection="column">
      <Text color="red" bold>
        {ICONS.warn} {TOOL_NAMES[platform]} not found on PATH.
      </Text>
      <Text color="gray" wrap="wrap">
        {INSTALL_HINTS[platform]}
      </Text>
    </Box>
  );
}

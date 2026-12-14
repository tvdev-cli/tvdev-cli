import React from 'react';
import { Box, Text } from 'ink';
import { ICONS } from '../theme.js';

export default function ErrorBox({ message }) {
  if (!message) return null;
  return (
    <Box borderStyle="round" borderColor="red" paddingX={1}>
      <Text color="red" wrap="wrap">
        {ICONS.cross}
        {'  '}
        {message}
      </Text>
    </Box>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useInput } from 'ink';
import Loader from '../components/Loader.js';
import { ICONS, PLATFORM_META } from '../theme.js';
import ErrorBox from '../components/ErrorBox.js';
import { PLATFORM_UTILS } from '../platforms/index.js';
import { deviceIdOf, deviceLabelOf } from '../platforms/device.js';
import { describeCommandError, isToolMissing } from '../platforms/errors.js';

const MAX_LINES = 50;
const WEBOS_LOG_NOTE = 'ares-log ships with the webOS OSE CLI; the webOS TV CLI has no log command.';

function describeLogError(error, platform) {
  const message = describeCommandError(error, platform);
  return platform === 'webos' && isToolMissing(error) ? `${message} ${WEBOS_LOG_NOTE}` : message;
}

export default function Logs({ focused, currentDevice, platform }) {
  const [lines, setLines] = useState([]);
  const [paused, setPaused] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState(null);
  const procRef = useRef(null);
  const pausedRef = useRef(false);

  const meta = PLATFORM_META[platform];
  const utils = PLATFORM_UTILS[platform];
  const device = deviceIdOf(currentDevice);

  function togglePause() {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }

  function startStream() {
    if (procRef.current) {
      procRef.current.kill();
      procRef.current = null;
    }
    setLines([]);
    setError(null);
    setStreaming(true);

    try {
      const opts = platform === 'webos' ? { device, follow: true, lines: 50 } : { serial: device };

      const proc = utils.spawnLogStream(opts);
      procRef.current = proc;

      proc.stdout?.on('data', chunk => {
        if (pausedRef.current) return;
        const newLines = chunk.toString().split('\n').filter(Boolean);
        setLines(prev => [...prev, ...newLines].slice(-MAX_LINES));
      });

      proc.stderr?.on('data', chunk => {
        setLines(prev => [...prev, `[stderr] ${chunk.toString().trim()}`].slice(-MAX_LINES));
      });

      proc.catch(e => {
        if (procRef.current !== proc) return;
        if (!e.isTerminated) setError(describeLogError(e, platform));
        setStreaming(false);
      });
    } catch (e) {
      setError(describeLogError(e, platform));
      setStreaming(false);
    }
  }

  useEffect(() => {
    if (device && focused) startStream();
    return () => {
      procRef.current?.kill();
      procRef.current = null;
    };
  }, [device, focused, platform]);

  useInput(
    input => {
      if (!focused) return;
      if (input === 'p') togglePause();
      if (input === 'c') setLines([]);
      if (input === 'r') startStream();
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

  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <Box justifyContent="space-between">
        <Text bold color={meta.color}>
          {ICONS.logs}
          {'  Log Viewer  '}
          <Text color="gray">[{deviceLabelOf(currentDevice)}]</Text>
        </Text>
        <Text color={paused ? 'yellow' : 'green'}>
          {paused ? `${ICONS.stopped} PAUSED` : streaming ? `${ICONS.running} LIVE` : `${ICONS.disconnected} STOPPED`}
        </Text>
      </Box>

      <ErrorBox message={error} />

      {!streaming && !error && <Loader label="Starting log stream..." color={meta.color} />}

      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor="gray"
        paddingX={1}
        height={Math.max(10, (process.stdout.rows || 30) - 12)}
      >
        {lines.length === 0 && <Text color="gray">{'  Waiting for log output...'}</Text>}
        {lines.map((line, i) => {
          const isError = /error|fatal|critical|\sE\//i.test(line);
          const isWarning = /warn|\sW\//i.test(line);
          return (
            <Text key={i} color={isError ? 'red' : isWarning ? 'yellow' : 'white'} wrap="truncate">
              {line}
            </Text>
          );
        })}
      </Box>

      <Text dimColor>
        {'[p] Pause/Resume  [c] Clear  [r] Restart  '}
        {lines.length}/{MAX_LINES} lines
      </Text>
    </Box>
  );
}

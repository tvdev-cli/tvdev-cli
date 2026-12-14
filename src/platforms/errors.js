import { INSTALL_HINTS } from './installHints.js';

function firstMeaningfulLine(text) {
  return (
    String(text ?? '')
      .split('\n')
      .map(line => line.trim())
      .find(Boolean) ?? ''
  );
}

function toolNameOf(error) {
  const fromCommand = String(error?.command ?? '').split(' ')[0];
  return error?.path ?? (fromCommand || 'Required tool');
}

export function isToolMissing(error) {
  return error?.code === 'ENOENT';
}

export function describeCommandError(error, platform) {
  if (isToolMissing(error)) {
    return `${toolNameOf(error)} not found on PATH. ${INSTALL_HINTS[platform] ?? ''}`.trim();
  }
  if (error?.timedOut) {
    return `${toolNameOf(error)} timed out. Check that the device is reachable.`;
  }
  return (
    firstMeaningfulLine(error?.stderr) ||
    firstMeaningfulLine(error?.shortMessage) ||
    firstMeaningfulLine(error?.message) ||
    'Unknown error'
  );
}

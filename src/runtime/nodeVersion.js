export const MINIMUM_NODE_MAJOR = 18;

export function parseNodeMajor(version) {
  const major = Number.parseInt(
    String(version ?? '')
      .trim()
      .replace(/^v/, '')
      .split('.')[0],
    10,
  );
  return Number.isNaN(major) ? null : major;
}

export function evaluateNodeVersion(version, minimumMajor = MINIMUM_NODE_MAJOR) {
  const major = parseNodeMajor(version);
  return {
    major,
    supported: major !== null && major >= minimumMajor,
    isLts: major !== null && major % 2 === 0,
  };
}

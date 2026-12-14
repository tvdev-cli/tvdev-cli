const NETWORK_SERIAL = /^(.+):(\d+)$/;

export function deviceIdOf(device) {
  return device?.serial ?? device?.name ?? null;
}

export function deviceLabelOf(device) {
  return device?.name ?? device?.serial ?? '';
}

export function deviceKeyOf(device, index) {
  return `${deviceIdOf(device) ?? 'device'}-${index}`;
}

export function networkAddressOf(device) {
  const match = String(device?.serial ?? '').match(NETWORK_SERIAL);
  return match ? { host: match[1], port: Number(match[2]) } : null;
}

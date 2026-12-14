export function parseProcessNames(output) {
  return String(output ?? '')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !/^(USER|PID|NAME)\b/.test(line))
    .map(line => line.split(/\s+/).at(-1))
    .filter(Boolean);
}

export function monkeyFoundNoActivity(output) {
  return /No activities found to run/i.test(String(output ?? ''));
}

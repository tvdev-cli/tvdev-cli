export function parseSdbDevices(output) {
  return output
    .split('\n')
    .filter(l => l.trim() && !l.startsWith('List of devices'))
    .map(line => {
      const parts = line.trim().split(/\s+/);
      const serial = parts[0] || '';
      const status = parts[1] || '';
      const extra  = parts.slice(2).join(' ');
      const hostMatch = serial.match(/^(.+):(\d+)$/);
      return {
        name:    extra || serial,
        serial,
        host:    hostMatch ? hostMatch[1] : serial,
        port:    hostMatch ? hostMatch[2] : '26101',
        status,
        default: false,
      };
    })
    .filter(d => d.serial && d.status === 'device');
}

export function parseTizenTemplates(output) {
  return String(output ?? '')
    .split('\n')
    .map(line => line.trim().match(/^(?:\d+\.\s+)?([A-Za-z][\w-]*)(?:\s{2,}(.*))?$/))
    .filter(Boolean)
    .map(match => ({ name: match[1], description: (match[2] ?? '').trim() }));
}

function fieldOf(line, field) {
  const match = line.match(new RegExp(`${field}\\s*(?:\\[([^\\]]*)\\]|:\\s*(\\S+))`));
  return match ? (match[1] ?? match[2]).trim() : '';
}

export function parseTizenApps(output) {
  return String(output ?? '')
    .split('\n')
    .filter(line => line.includes('pkgid'))
    .map(line => {
      const id = fieldOf(line, 'pkgid');
      const name = fieldOf(line, 'name');
      return id ? { id, name, version: fieldOf(line, 'version'), appId: name ? `${id}.${name}` : id } : null;
    })
    .filter(Boolean);
}

export function parseEmulatorNames(output) {
  return String(output ?? '')
    .split('\n')
    .map(line => line.trim())
    .filter(line => /^[\w.-]+$/.test(line))
    .map(name => ({ name, type: '', api: '' }));
}

export function parseWgtFilename(output, outDir) {
  const match = output.match(/[\w.-]+\.wgt/);
  return match ? `${outDir}/${match[0]}` : null;
}

export function parseSdbLog(line) {
  const isError   = /E\//.test(line);
  const isWarning = /W\//.test(line);
  const isDebug   = /D\//.test(line);
  return { line, level: isError ? 'error' : isWarning ? 'warning' : isDebug ? 'debug' : 'info' };
}

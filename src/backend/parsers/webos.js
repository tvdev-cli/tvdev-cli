const DEVICE_INFO = /^(?:([^@\s]+)@)?([^:\s]+)(?::(\d+))?$/;

export function parseDeviceTable(output) {
  return String(output ?? '')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !/^-+(\s+-+)*$/.test(line) && !/^name\s/i.test(line))
    .map(line => {
      const isDefault = line.includes('(default)');
      const parts = line.replace('(default)', ' ').trim().split(/\s+/);
      const info = (parts[1] ?? '').match(DEVICE_INFO);
      const legacyColumns = info && !info[1] && !info[3];
      return {
        name: parts[0] || '',
        host: info ? info[2] : '',
        port: legacyColumns ? (parts[2] || '22') : (info?.[3] || '22'),
        username: legacyColumns ? (parts[3] || 'root') : (info?.[1] || 'root'),
        default: isDefault,
      };
    })
    .filter(device => device.name);
}

export function extractInspectorUrl(output) {
  const match = String(output ?? '').match(/https?:\/\/[^\s'"]+/);
  return match ? match[0] : null;
}

export function parseInstalledApps(output) {
  return output
    .split('\n')
    .filter(l => l.trim() && !l.toLowerCase().startsWith('list'))
    .map(line => {
      const parts = line.trim().split(/\s+/);
      return { id: parts[0], version: parts[1] || '', title: parts.slice(2).join(' ') };
    })
    .filter(a => a.id);
}

export function parseRunningApps(output) {
  return output
    .split('\n')
    .filter(l => l.trim() && !l.toLowerCase().startsWith('running'))
    .map(l => l.trim())
    .filter(Boolean);
}

export function parseTemplates(output) {
  return output
    .split('\n')
    .filter(l => l.trim() && !l.startsWith('Available'))
    .map(l => {
      const parts = l.trim().split(/\s{2,}/);
      return { name: parts[0], description: parts[1] || '' };
    })
    .filter(t => t.name);
}

export function parseIpkFilename(output, outDir) {
  const match = output.match(/[\w.-]+\.ipk/);
  return match ? `${outDir}/${match[0]}` : null;
}

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const TIZEN_APPLICATION_ID = /<tizen:application\b[^>]*\bid\s*=\s*"([^"]+)"/;

export async function readWebosAppId(appDir) {
  const raw = await readFile(join(appDir, 'appinfo.json'), 'utf8');
  const id = JSON.parse(raw).id;
  if (!id) throw new Error(`appinfo.json in ${appDir} has no "id"`);
  return id;
}

export function parseTizenApplicationId(configXml) {
  const match = String(configXml ?? '').match(TIZEN_APPLICATION_ID);
  return match ? match[1] : null;
}

export async function readTizenAppId(projectDir) {
  const id = parseTizenApplicationId(await readFile(join(projectDir, 'config.xml'), 'utf8'));
  if (!id) throw new Error(`config.xml in ${projectDir} has no <tizen:application id>`);
  return id;
}

export async function resolveDeployAppId({ platform, sourcePath, packageName }) {
  if (platform === 'webos') return readWebosAppId(sourcePath);
  if (platform === 'tizen') return readTizenAppId(sourcePath);
  return packageName?.trim() || null;
}

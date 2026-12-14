import { execa } from 'execa';

export async function startDetached(file, args) {
  const subprocess = execa(file, args, { detached: true, stdio: 'ignore', timeout: 0 });
  subprocess.catch(() => {});
  await new Promise((resolve, reject) => {
    subprocess.once('spawn', resolve);
    subprocess.once('error', reject);
  });
  subprocess.unref();
}

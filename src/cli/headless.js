import { PassThrough } from 'node:stream';

export function createHeadlessStdin() {
  const stdin = new PassThrough();
  const ttyLike = Object.assign(stdin, {
    isTTY: true,
    setRawMode: () => stdin,
    ref: () => stdin,
    unref: () => stdin,
  });
  return /** @type {NodeJS.ReadStream} */ (/** @type {unknown} */ (ttyLike));
}

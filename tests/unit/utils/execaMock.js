import { EventEmitter } from 'node:events';
import { vi } from 'vitest';
import { execa } from 'execa';

export const execaMock = vi.mocked(execa);

export function resolveExeca({ stdout = '', stderr = '' } = {}) {
  execaMock.mockResolvedValueOnce({ stdout, stderr });
}

export function rejectExeca(message = 'command failed') {
  execaMock.mockRejectedValueOnce(new Error(message));
}

export function lastExecaCall() {
  const [file, args, options] = execaMock.mock.calls.at(-1);
  return { file, args, options };
}

export function fakeDetachedProcess({ failWith } = {}) {
  const emitter = new EventEmitter();
  const settled = failWith ? Promise.reject(failWith) : new Promise(() => {});
  settled.catch(() => {});
  const subprocess = Object.assign(settled, {
    once: emitter.once.bind(emitter),
    unref: vi.fn(),
  });
  queueMicrotask(() => (failWith ? emitter.emit('error', failWith) : emitter.emit('spawn')));
  return subprocess;
}

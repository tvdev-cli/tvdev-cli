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

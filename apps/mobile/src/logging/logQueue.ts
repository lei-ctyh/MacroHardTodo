export interface DiagnosticFiles {
  size(): number;
  rotate(): Promise<void>;
  append(line: string): Promise<void>;
  read(): Promise<string>;
}

/** Serialize rotation, append and export so sharing never reads a partial write. */
export function createLogQueue(files: DiagnosticFiles, onFailure: () => void, limit = 512 * 1024) {
  let pending = Promise.resolve();
  const encoder = new TextEncoder();
  function append(line: string, onWritten?: () => void) {
    const text = `${line}\n`;
    pending = pending.then(async () => {
      const bytes = encoder.encode(text).length;
      if (bytes > limit) throw new Error("Oversized diagnostic entry");
      if (files.size() + bytes > limit) await files.rotate();
      await files.append(text);
      onWritten?.();
    }).catch(onFailure);
  }
  function read() {
    const result = pending.then(() => files.read());
    pending = result.then(() => undefined, onFailure);
    return result;
  }
  return { append, read, flush: () => pending };
}

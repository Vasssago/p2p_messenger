import { assertFileSize } from "./constraints";

export const DEFAULT_CHUNK_SIZE = 64 * 1024;

export interface FileChunk {
  index: number;
  total: number;
  bytes: Uint8Array;
}

export function chunkBuffer(
  source: Uint8Array,
  chunkSize: number = DEFAULT_CHUNK_SIZE
): FileChunk[] {
  if (chunkSize <= 0) {
    throw new Error("chunkSize must be positive");
  }

  assertFileSize(source.byteLength);

  const total = Math.ceil(source.byteLength / chunkSize);
  const chunks: FileChunk[] = [];

  for (let index = 0; index < total; index += 1) {
    const start = index * chunkSize;
    const end = Math.min(start + chunkSize, source.byteLength);
    chunks.push({
      index,
      total,
      bytes: source.slice(start, end)
    });
  }

  return chunks;
}

export function combineChunks(chunks: readonly FileChunk[]): Uint8Array {
  if (chunks.length === 0) {
    return new Uint8Array();
  }

  const sorted = [...chunks].sort((a, b) => a.index - b.index);
  const totalLength = sorted.reduce((sum, chunk) => sum + chunk.bytes.byteLength, 0);
  const result = new Uint8Array(totalLength);

  let offset = 0;
  for (const chunk of sorted) {
    result.set(chunk.bytes, offset);
    offset += chunk.bytes.byteLength;
  }

  return result;
}

export function transferProgress(sentChunks: number, totalChunks: number): number {
  if (totalChunks <= 0) {
    return 0;
  }

  const ratio = Math.min(1, Math.max(0, sentChunks / totalChunks));
  return Math.round(ratio * 100);
}

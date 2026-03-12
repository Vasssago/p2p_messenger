import { describe, expect, it } from "vitest";

import { MAX_FILE_SIZE_BYTES } from"../constraints";
import { chunkBuffer, combineChunks, transferProgress } from "../fileTransfer";

describe("Chunk-based file transfer", () => {
  it("splits file into chunks and restores original bytes", () => {
    const source = new Uint8Array(150_000).map((_, idx) => idx % 255);

    const chunks = chunkBuffer(source, 64 * 1024);
    const restored = combineChunks(chunks);

    expect(chunks).toHaveLength(3);
    expect(restored).toEqual(source);
  });

  it("calculates transfer progress", () => {
    expect(transferProgress(0, 10)).toBe(0);
    expect(transferProgress(5, 10)).toBe(50);
    expect(transferProgress(10, 10)).toBe(100);
  });

  it("rejects oversized payload", () => {
    const oversized = new Uint8Array(MAX_FILE_SIZE_BYTES + 1);
    expect(() => chunkBuffer(oversized)).toThrow(/30\s*mb/i);
  });
});

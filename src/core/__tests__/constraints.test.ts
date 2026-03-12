import { describe, expect, it } from "vitest";

import {
  MAX_DB_SIZE_BYTES,
  MAX_FILE_SIZE_BYTES,
  MAX_GROUP_MEMBERS,
  MAX_MESSAGES_PER_CHAT,
  assertFileSize,
  assertGroupLimit,
  trimMessagesToLimit
} from "../constraints";

describe("Core constraints", () => {
  it("keeps specification limits", () => {
    expect(MAX_GROUP_MEMBERS).toBe(3);
    expect(MAX_MESSAGES_PER_CHAT).toBe(10_000);
    expect(MAX_FILE_SIZE_BYTES).toBe(30 * 1024 * 1024);
    expect(MAX_DB_SIZE_BYTES).toBe(1024 * 1024 * 1024);
  });

  it("enforces group size cap", () => {
    expect(() => assertGroupLimit(3)).not.toThrow();
    expect(() => assertGroupLimit(4)).toThrow(/group/i);
  });

  it("trims history to 10k messages and keeps latest", () => {
    const input = Array.from({ length: 10_050 }, (_, idx) => ({ id: `${idx}` }));
    const trimmed = trimMessagesToLimit(input);

    expect(trimmed).toHaveLength(10_000);
    expect(trimmed[0].id).toBe("50");
    expect(trimmed[trimmed.length - 1].id).toBe("10049");
  });

  it("rejects files larger than 30MB", () => {
    expect(() => assertFileSize(MAX_FILE_SIZE_BYTES)).not.toThrow();
    expect(() => assertFileSize(MAX_FILE_SIZE_BYTES + 1)).toThrow(/30\s*mb/i);
  });
});

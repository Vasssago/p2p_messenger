import { describe, expect, it } from "vitest";

import { getHistoryPage } from "../history";

describe("History lazy loading", () => {
  it("loads messages in pages from newest to oldest", () => {
    const messages = Array.from({ length: 25 }, (_, idx) => idx + 1);

    const page1 = getHistoryPage(messages, null, 10);
    expect(page1.items).toEqual([16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
    expect(page1.nextCursor).toBe(15);

    const page2 = getHistoryPage(messages, page1.nextCursor, 10);
    expect(page2.items).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(page2.nextCursor).toBe(5);

    const page3 = getHistoryPage(messages, page2.nextCursor, 10);
    expect(page3.items).toEqual([1, 2, 3, 4, 5]);
    expect(page3.nextCursor).toBeNull();
  });

  it("handles empty history", () => {
    const page = getHistoryPage<string>([], null, 20);

    expect(page.items).toEqual([]);
    expect(page.nextCursor).toBeNull();
  });
});

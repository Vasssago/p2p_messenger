export interface HistoryPage<T> {
  items: T[];
  nextCursor: number | null;
}

export function getHistoryPage<T>(
  messages: readonly T[],
  cursor: number | null,
  pageSize: number
): HistoryPage<T> {
  if (pageSize <= 0) {
    throw new Error("pageSize must be positive");
  }

  if (messages.length === 0) {
    return { items: [], nextCursor: null };
  }

  const end = cursor ?? messages.length;
  const start = Math.max(0, end - pageSize);
  const items = messages.slice(start, end);
  const nextCursor = start === 0 ? null : start;

  return { items, nextCursor };
}

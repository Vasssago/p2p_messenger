export type RateLimiter = (bytesToSend: number) => Promise<void>;

export function createRateLimiter(limitKbps: number | null): RateLimiter {
  if (!limitKbps || limitKbps <= 0) {
    return async () => Promise.resolve();
  }

  const bytesPerSecond = (limitKbps * 1024) / 8;
  let nextFreeTimestamp = 0;

  return async (bytesToSend: number): Promise<void> => {
    if (bytesToSend <= 0) {
      return;
    }

    const now = Date.now();
    const scheduledAt = Math.max(now, nextFreeTimestamp);
    const waitMs = scheduledAt - now;
    const durationMs = (bytesToSend / bytesPerSecond) * 1000;

    nextFreeTimestamp = scheduledAt + durationMs;

    if (waitMs > 0) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, waitMs);
      });
    }
  };
}

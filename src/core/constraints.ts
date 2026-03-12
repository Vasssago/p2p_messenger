export const MAX_GROUP_MEMBERS = 3;
export const MAX_MESSAGES_PER_CHAT = 10_000;
export const MAX_FILE_SIZE_BYTES = 30 * 1024 * 1024;
export const MAX_DB_SIZE_BYTES = 1024 * 1024 * 1024;

export function assertGroupLimit(memberCount: number): void {
  if (memberCount > MAX_GROUP_MEMBERS) {
    throw new Error(`Group limit exceeded: max ${MAX_GROUP_MEMBERS} users`);
  }
}

export function assertFileSize(fileSizeInBytes: number): void {
  if (fileSizeInBytes > MAX_FILE_SIZE_BYTES) {
    throw new Error("File size exceeds 30 MB limit");
  }
}

export function assertDatabaseSize(sizeInBytes: number): void {
  if (sizeInBytes > MAX_DB_SIZE_BYTES) {
    throw new Error("Database size exceeds 1 GB limit");
  }
}

export function trimMessagesToLimit<T>(messages: readonly T[]): T[] {
  if (messages.length <= MAX_MESSAGES_PER_CHAT) {
    return [...messages];
  }

  return messages.slice(messages.length - MAX_MESSAGES_PER_CHAT);
}

export function estimateUtf8Bytes(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

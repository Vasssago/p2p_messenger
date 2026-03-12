import { trimMessagesToLimit } from "./constraints";

import type { ChatMessage } from "../types";

function messageVersion(message: ChatMessage): number {
  return Math.max(message.createdAt, message.editedAt ?? 0, message.deletedAt ?? 0);
}

export function synchronizeHistory(
  localMessages: readonly ChatMessage[],
  remoteMessages: readonly ChatMessage[]
): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();

  for (const message of localMessages) {
    byId.set(message.id, message);
  }

  for (const message of remoteMessages) {
    const existing = byId.get(message.id);
    if (!existing || messageVersion(message) >= messageVersion(existing)) {
      byId.set(message.id, message);
    }
  }

  const merged = [...byId.values()].sort((left, right) => left.createdAt - right.createdAt);
  return trimMessagesToLimit(merged);
}

import { v4 as uuidv4 } from "uuid";

import type { ChatMessage, MessageKind, MessageStatus } from "../types";

const STATUS_ORDER: Record<MessageStatus, number> = {
  sent: 0,
  delivered: 1,
  read: 2
};

export interface CreateMessageInput {
  chatId: string;
  senderId: string;
  body: string;
  type: MessageKind;
  createdAt?: number;
}

export function createMessage(input: CreateMessageInput): ChatMessage {
  return {
    id: uuidv4(),
    chatId: input.chatId,
    senderId: input.senderId,
    body: input.body,
    type: input.type,
    status: "sent",
    createdAt: input.createdAt ?? Date.now(),
    reactions: {}
  };
}

export function updateMessageStatus(
  current: MessageStatus,
  target: MessageStatus
): MessageStatus {
  return STATUS_ORDER[target] >= STATUS_ORDER[current] ? target : current;
}

export function applyReaction(
  message: ChatMessage,
  emoji: string,
  userId: string
): ChatMessage {
  const existingUsers = message.reactions[emoji] ?? [];
  const alreadyReacted = existingUsers.includes(userId);

  return {
    ...message,
    reactions: {
      ...message.reactions,
      [emoji]: alreadyReacted ? existingUsers : [...existingUsers, userId]
    }
  };
}

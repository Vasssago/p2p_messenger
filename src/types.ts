export type MessageKind = "text" | "image" | "file" | "audio";

export type MessageStatus = "sent" | "delivered" | "read";

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  body: string;
  type: MessageKind;
  status: MessageStatus;
  createdAt: number;
  editedAt?: number;
  deletedAt?: number;
  reactions: Record<string, string[]>;
}

export interface Chat {
  id: string;
  title: string;
  participants: string[];
  isGroup: boolean;
  messages: ChatMessage[];
  typingUserIds: string[];
  createdAt: number;
}

export interface InviteSignalData {
  sdp?: string;
  ice?: string[];
  [key: string]: unknown;
}

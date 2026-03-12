import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import { MAX_GROUP_MEMBERS, trimMessagesToLimit } from "../core/constraints";
import { updateMessageStatus } from "../core/messages";
import type { Chat, ChatMessage } from "../types";

interface CreateChatPayload {
  id: string;
  title: string;
  participants: string[];
}

interface AppendMessagePayload {
  chatId: string;
  message: ChatMessage;
}

interface TypingIndicatorPayload {
  chatId: string;
  userId: string;
  isTyping: boolean;
}

interface EditMessagePayload {
  chatId: string;
  messageId: string;
  body: string;
}

interface DeleteMessagePayload {
  chatId: string;
  messageId: string;
}

interface AddReactionPayload {
  chatId: string;
  messageId: string;
  emoji: string;
  userId: string;
}

interface SetMessageStatusPayload {
  chatId: string;
  messageId: string;
  status: ChatMessage["status"];
}

interface ReplaceChatMessagesPayload {
  chatId: string;
  messages: ChatMessage[];
}

export interface ChatsState {
  chats: Chat[];
  lastError: string | null;
}

const initialState: ChatsState = {
  chats: [],
  lastError: null
};

function createChat(payload: CreateChatPayload, isGroup: boolean): Chat {
  return {
    id: payload.id,
    title: payload.title,
    participants: payload.participants,
    isGroup,
    messages: [],
    typingUserIds: [],
    createdAt: Date.now()
  };
}

const chatsSlice = createSlice({
  name: "chats",
  initialState,
  reducers: {
    createGroupChat: (state, action: PayloadAction<CreateChatPayload>) => {
      if (action.payload.participants.length > MAX_GROUP_MEMBERS) {
        state.lastError = `Group supports up to ${MAX_GROUP_MEMBERS} users`;
        return;
      }

      state.chats.push(createChat(action.payload, true));
      state.lastError = null;
    },
    createDirectChat: (state, action: PayloadAction<CreateChatPayload>) => {
      state.chats.push(createChat(action.payload, false));
      state.lastError = null;
    },
    appendMessage: (state, action: PayloadAction<AppendMessagePayload>) => {
      const chat = state.chats.find((entry) => entry.id === action.payload.chatId);
      if (!chat) {
        state.lastError = "Chat not found";
        return;
      }

      chat.messages = trimMessagesToLimit([...chat.messages, action.payload.message]);
      state.lastError = null;
    },
    editMessage: (state, action: PayloadAction<EditMessagePayload>) => {
      const chat = state.chats.find((entry) => entry.id === action.payload.chatId);
      const message = chat?.messages.find((entry) => entry.id === action.payload.messageId);
      if (!message) {
        state.lastError = "Message not found";
        return;
      }

      message.body = action.payload.body;
      message.editedAt = Date.now();
      state.lastError = null;
    },
    deleteMessage: (state, action: PayloadAction<DeleteMessagePayload>) => {
      const chat = state.chats.find((entry) => entry.id === action.payload.chatId);
      const message = chat?.messages.find((entry) => entry.id === action.payload.messageId);
      if (!message) {
        state.lastError = "Message not found";
        return;
      }

      message.body = "[deleted]";
      message.deletedAt = Date.now();
      state.lastError = null;
    },
    addReaction: (state, action: PayloadAction<AddReactionPayload>) => {
      const chat = state.chats.find((entry) => entry.id === action.payload.chatId);
      const message = chat?.messages.find((entry) => entry.id === action.payload.messageId);
      if (!message) {
        state.lastError = "Message not found";
        return;
      }

      const users = message.reactions[action.payload.emoji] ?? [];
      if (!users.includes(action.payload.userId)) {
        message.reactions[action.payload.emoji] = [...users, action.payload.userId];
      }

      state.lastError = null;
    },
    setMessageStatus: (state, action: PayloadAction<SetMessageStatusPayload>) => {
      const chat = state.chats.find((entry) => entry.id === action.payload.chatId);
      const message = chat?.messages.find((entry) => entry.id === action.payload.messageId);
      if (!message) {
        state.lastError = "Message not found";
        return;
      }

      message.status = updateMessageStatus(message.status, action.payload.status);
      state.lastError = null;
    },
    replaceChatMessages: (
      state,
      action: PayloadAction<ReplaceChatMessagesPayload>
    ) => {
      const chat = state.chats.find((entry) => entry.id === action.payload.chatId);
      if (!chat) {
        state.lastError = "Chat not found";
        return;
      }

      chat.messages = trimMessagesToLimit(
        [...action.payload.messages].sort((a, b) => a.createdAt - b.createdAt)
      );
      state.lastError = null;
    },
    setTypingIndicator: (state, action: PayloadAction<TypingIndicatorPayload>) => {
      const chat = state.chats.find((entry) => entry.id === action.payload.chatId);
      if (!chat) {
        state.lastError = "Chat not found";
        return;
      }

      if (action.payload.isTyping) {
        if (!chat.typingUserIds.includes(action.payload.userId)) {
          chat.typingUserIds.push(action.payload.userId);
        }
      } else {
        chat.typingUserIds = chat.typingUserIds.filter(
          (userId) => userId !== action.payload.userId
        );
      }

      state.lastError = null;
    }
  }
});

export const {
  createGroupChat,
  createDirectChat,
  appendMessage,
  editMessage,
  deleteMessage,
  addReaction,
  setMessageStatus,
  replaceChatMessages,
  setTypingIndicator
} = chatsSlice.actions;

export const chatsReducer = chatsSlice.reducer;

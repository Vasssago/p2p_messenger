import { describe, expect, it } from "vitest";

import {
  addReaction,
  appendMessage,
  chatsReducer,
  createGroupChat,
  deleteMessage,
  editMessage,
  setTypingIndicator
} from "../chatsSlice";

describe("Chats slice", () => {
  it("rejects groups with more than 3 participants", () => {
    const nextState = chatsReducer(
      undefined,
      createGroupChat({
        id: "g1",
        title: "test",
        participants: ["u1", "u2", "u3", "u4"]
      })
    );

    expect(nextState.chats).toHaveLength(0);
    expect(nextState.lastError).toMatch(/3/);
  });

  it("keeps only latest 10000 messages in chat", () => {
    let state = chatsReducer(
      undefined,
      createGroupChat({
        id: "g1",
        title: "group",
        participants: ["u1", "u2", "u3"]
      })
    );

    for (let idx = 0; idx < 10_010; idx += 1) {
      state = chatsReducer(
        state,
        appendMessage({
          chatId: "g1",
          message: {
            id: `${idx}`,
            chatId: "g1",
            senderId: "u1",
            body: `${idx}`,
            type: "text",
            status: "sent",
            createdAt: idx,
            reactions: {}
          }
        })
      );
    }

    expect(state.chats[0].messages).toHaveLength(10_000);
    expect(state.chats[0].messages[0].id).toBe("10");
  });

  it("tracks typing indicators", () => {
    let state = chatsReducer(
      undefined,
      createGroupChat({
        id: "g1",
        title: "group",
        participants: ["u1", "u2", "u3"]
      })
    );

    state = chatsReducer(
      state,
      setTypingIndicator({ chatId: "g1", userId: "u2", isTyping: true })
    );
    expect(state.chats[0].typingUserIds).toContain("u2");

    state = chatsReducer(
      state,
      setTypingIndicator({ chatId: "g1", userId: "u2", isTyping: false })
    );
    expect(state.chats[0].typingUserIds).not.toContain("u2");
  });

  it("supports reactions, edit and delete", () => {
    let state = chatsReducer(
      undefined,
      createGroupChat({
        id: "g1",
        title: "group",
        participants: ["u1", "u2", "u3"]
      })
    );

    state = chatsReducer(
      state,
      appendMessage({
        chatId: "g1",
        message: {
          id: "m1",
          chatId: "g1",
          senderId: "u1",
          body: "hello",
          type: "text",
          status: "sent",
          createdAt: 1,
          reactions: {}
        }
      })
    );

    state = chatsReducer(
      state,
      addReaction({
        chatId: "g1",
        messageId: "m1",
        emoji: "👍",
        userId: "u2"
      })
    );
    expect(state.chats[0].messages[0].reactions["👍"]).toEqual(["u2"]);

    state = chatsReducer(
      state,
      editMessage({
        chatId: "g1",
        messageId: "m1",
        body: "edited"
      })
    );
    expect(state.chats[0].messages[0].body).toBe("edited");
    expect(state.chats[0].messages[0].editedAt).toBeDefined();

    state = chatsReducer(
      state,
      deleteMessage({
        chatId: "g1",
        messageId: "m1"
      })
    );
    expect(state.chats[0].messages[0].body).toBe("[deleted]");
    expect(state.chats[0].messages[0].deletedAt).toBeDefined();
  });
});

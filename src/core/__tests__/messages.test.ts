import { describe, expect, it } from "vitest";

import { createMessage, updateMessageStatus } from "../messages";

describe("Message statuses", () => {
  it("defaults to sent status", () => {
    const message = createMessage({
      chatId: "chat-1",
      senderId: "u1",
      body: "hello",
      type: "text"
    });

    expect(message.status).toBe("sent");
  });

  it("allows only forward status transitions", () => {
    expect(updateMessageStatus("sent", "delivered")).toBe("delivered");
    expect(updateMessageStatus("delivered", "read")).toBe("read");
    expect(updateMessageStatus("read", "sent")).toBe("read");
  });
});

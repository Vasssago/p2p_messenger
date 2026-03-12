import { describe, expect, it } from "vitest";

import { decodeInvite, encodeInvite, type InvitePayload } from "../invite";

describe("Invite links", () => {
  it("encodes and decodes invite payload", () => {
    const payload: InvitePayload = {
      userId: "user-1",
      nickname: "alice",
      publicKey: "pub-key",
      signal: {
        sdp: "offer",
        ice: ["cand-1"]
      },
      issuedAt: 1_711_111_111
    };

    const invite = encodeInvite(payload);
    const decoded = decodeInvite(invite);

    expect(invite.startsWith("p2pmsg://invite/")).toBe(true);
    expect(decoded).toEqual(payload);
  });

  it("rejects malformed invite", () => {
    expect(() => decodeInvite("https://example.com")).toThrow(/invite/i);
    expect(() => decodeInvite("p2pmsg://invite/@@bad@@")).toThrow();
  });
});

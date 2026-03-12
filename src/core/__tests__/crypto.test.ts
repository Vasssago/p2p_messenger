import { describe, expect, it } from "vitest";

import {
  buildKeyConfirmationCode,
  decryptMessage,
  encryptMessage,
  generateIdentity,
  keyFingerprint
} from "../crypto";

describe("E2EE crypto", () => {
  it("encrypts and decrypts message for recipient", () => {
    const alice = generateIdentity();
    const bob = generateIdentity();

    const encrypted = encryptMessage("hello p2p", alice.privateKey, bob.publicKey);
    const decrypted = decryptMessage(encrypted, bob.privateKey, alice.publicKey);

    expect(decrypted).toBe("hello p2p");
  });

  it("fails decryption with wrong key", () => {
    const alice = generateIdentity();
    const bob = generateIdentity();
    const mallory = generateIdentity();

    const encrypted = encryptMessage("top secret", alice.privateKey, bob.publicKey);

    expect(() => decryptMessage(encrypted, mallory.privateKey, alice.publicKey)).toThrow();
  });

  it("builds deterministic key fingerprint and symmetric confirmation code", () => {
    const alice = generateIdentity();
    const bob = generateIdentity();

    const fingerprint = keyFingerprint(alice.publicKey);
    const codeA = buildKeyConfirmationCode(alice.publicKey, bob.publicKey);
    const codeB = buildKeyConfirmationCode(bob.publicKey, alice.publicKey);

    expect(fingerprint).toMatch(/^[a-f0-9]{64}$/);
    expect(codeA).toBe(codeB);
    expect(codeA).toMatch(/^[0-9]{12}$/);
  });
});

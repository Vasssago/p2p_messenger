import type { InviteSignalData } from "../types";

const INVITE_PREFIX = "p2pmsg://invite/";

export interface InvitePayload {
  userId: string;
  nickname: string;
  publicKey: string;
  signal: InviteSignalData;
  issuedAt: number;
}

function encodeBase64(input: string): string {
  if (typeof globalThis.btoa === "function") {
    return globalThis.btoa(input);
  }

  const maybeBuffer = (
    globalThis as {
      Buffer?: {
        from(value: string, encoding: string): { toString(encoding: string): string };
      };
    }
  ).Buffer;
  if (!maybeBuffer) {
    throw new Error("Base64 encoder is not available");
  }

  return maybeBuffer.from(input, "utf-8").toString("base64");
}

function decodeBase64(input: string): string {
  if (typeof globalThis.atob === "function") {
    return globalThis.atob(input);
  }

  const maybeBuffer = (
    globalThis as {
      Buffer?: {
        from(value: string, encoding: string): { toString(encoding: string): string };
      };
    }
  ).Buffer;
  if (!maybeBuffer) {
    throw new Error("Base64 decoder is not available");
  }

  return maybeBuffer.from(input, "base64").toString("utf-8");
}

function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(base64Url: string): string {
  const padded = `${base64Url}===`.slice(0, Math.ceil(base64Url.length / 4) * 4);
  return padded.replace(/-/g, "+").replace(/_/g, "/");
}

function validatePayload(payload: InvitePayload): void {
  if (!payload.userId || !payload.nickname || !payload.publicKey) {
    throw new Error("Invite payload is missing required fields");
  }
}

export function encodeInvite(payload: InvitePayload): string {
  validatePayload(payload);
  const raw = JSON.stringify(payload);
  return `${INVITE_PREFIX}${toBase64Url(encodeBase64(raw))}`;
}

export function decodeInvite(inviteLink: string): InvitePayload {
  if (!inviteLink.startsWith(INVITE_PREFIX)) {
    throw new Error("Invalid invite link format");
  }

  const encodedPayload = inviteLink.slice(INVITE_PREFIX.length);

  try {
    const decoded = decodeBase64(fromBase64Url(encodedPayload));
    const payload = JSON.parse(decoded) as InvitePayload;
    validatePayload(payload);
    return payload;
  } catch (error) {
    throw new Error(`Failed to parse invite: ${(error as Error).message}`);
  }
}

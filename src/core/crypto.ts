import nacl from "tweetnacl";
import * as naclUtil from "tweetnacl-util";

export interface Identity {
  userId: string;
  publicKey: string;
  privateKey: string;
}

export interface EncryptedMessage {
  nonce: string;
  ciphertext: string;
}

function bytesToHex(input: Uint8Array): string {
  return Array.from(input)
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

function decodePublicKey(publicKey: string): Uint8Array {
  const decoded = naclUtil.decodeBase64(publicKey);
  if (decoded.length !== nacl.box.publicKeyLength) {
    throw new Error("Invalid public key");
  }
  return decoded;
}

function decodePrivateKey(privateKey: string): Uint8Array {
  const decoded = naclUtil.decodeBase64(privateKey);
  if (decoded.length !== nacl.box.secretKeyLength) {
    throw new Error("Invalid private key");
  }
  return decoded;
}

export function keyFingerprint(publicKey: string): string {
  const digest = nacl.hash(decodePublicKey(publicKey));
  return bytesToHex(digest.slice(0, 32));
}

export function buildKeyConfirmationCode(publicKeyA: string, publicKeyB: string): string {
  const ordered = [publicKeyA, publicKeyB].sort().join(":");
  const digest = nacl.hash(naclUtil.decodeUTF8(ordered));

  let packed = 0n;
  for (let index = 0; index < 8; index += 1) {
    packed = (packed << 8n) + BigInt(digest[index]);
  }

  const code = packed % 1_000_000_000_000n;
  return code.toString().padStart(12, "0");
}

export function generateIdentity(): Identity {
  const pair = nacl.box.keyPair();
  const publicKey = naclUtil.encodeBase64(pair.publicKey);

  return {
    userId: `user-${keyFingerprint(publicKey).slice(0, 12)}`,
    publicKey,
    privateKey: naclUtil.encodeBase64(pair.secretKey)
  };
}

export function encryptMessage(
  message: string,
  senderPrivateKey: string,
  recipientPublicKey: string
): EncryptedMessage {
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const ciphertext = nacl.box(
    naclUtil.decodeUTF8(message),
    nonce,
    decodePublicKey(recipientPublicKey),
    decodePrivateKey(senderPrivateKey)
  );

  return {
    nonce: naclUtil.encodeBase64(nonce),
    ciphertext: naclUtil.encodeBase64(ciphertext)
  };
}

export function decryptMessage(
  payload: EncryptedMessage,
  recipientPrivateKey: string,
  senderPublicKey: string
): string {
  const decrypted = nacl.box.open(
    naclUtil.decodeBase64(payload.ciphertext),
    naclUtil.decodeBase64(payload.nonce),
    decodePublicKey(senderPublicKey),
    decodePrivateKey(recipientPrivateKey)
  );

  if (!decrypted) {
    throw new Error("Failed to decrypt payload");
  }

  return naclUtil.encodeUTF8(decrypted);
}

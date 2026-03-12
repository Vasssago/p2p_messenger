import { MAX_MESSAGES_PER_CHAT, estimateUtf8Bytes } from "../core/constraints";

import type { MessageKind, MessageStatus } from "../types";

const DB_NAME = "p2p-messenger";
const DB_VERSION = 1;
const STORE_NAME = "messages";

export interface EncryptedMessageRecord {
  id: string;
  chatId: string;
  senderId: string;
  type: MessageKind;
  nonce: string;
  ciphertext: string;
  createdAt: number;
  status: MessageStatus;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("chatId", "chatId", { unique: false });
        store.createIndex("chatIdCreatedAt", ["chatId", "createdAt"], { unique: false });
      }
    };
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

export async function saveEncryptedMessage(record: EncryptedMessageRecord): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  store.put(record);

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });

  db.close();
}

export async function loadEncryptedMessages(
  chatId: string,
  limit: number = MAX_MESSAGES_PER_CHAT
): Promise<EncryptedMessageRecord[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);
  const index = store.index("chatId");
  const records = await requestResult(index.getAll(IDBKeyRange.only(chatId)));

  db.close();

  return records
    .sort((left, right) => left.createdAt - right.createdAt)
    .slice(Math.max(0, records.length - limit));
}

export async function deleteMessagesForChat(chatId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readwrite");
  const store = tx.objectStore(STORE_NAME);
  const index = store.index("chatId");

  await new Promise<void>((resolve, reject) => {
    const cursorRequest = index.openCursor(IDBKeyRange.only(chatId));

    cursorRequest.onerror = () => {
      reject(cursorRequest.error ?? new Error("Failed to iterate chat history"));
    };

    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) {
        resolve();
        return;
      }

      cursor.delete();
      cursor.continue();
    };
  });

  db.close();
}

export async function estimateStoredBytes(chatId?: string): Promise<number> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);

  const records = chatId
    ? await requestResult(store.index("chatId").getAll(IDBKeyRange.only(chatId)))
    : await requestResult(store.getAll());

  db.close();

  return records.reduce((sum, record) => {
    const payload = `${record.id}:${record.chatId}:${record.senderId}:${record.type}:${record.nonce}:${record.ciphertext}:${record.createdAt}:${record.status}`;
    return sum + estimateUtf8Bytes(payload);
  }, 0);
}

import { useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";

import { ChatList } from "./components/ChatList";
import { ChatWindow } from "./components/ChatWindow";
import { SettingsPanel } from "./components/SettingsPanel";
import {
  MAX_GROUP_MEMBERS,
  MAX_MESSAGES_PER_CHAT,
  assertGroupLimit
} from "./core/constraints";
import {
  decryptMessage,
  encryptMessage,
  generateIdentity,
  type EncryptedMessage,
  type Identity
} from "./core/crypto";
import { chunkBuffer, transferProgress } from "./core/fileTransfer";
import { decodeInvite, encodeInvite } from "./core/invite";
import { createMessage } from "./core/messages";
import { createRateLimiter } from "./core/rateLimiter";
import { synchronizeHistory } from "./core/sync";
import {
  deleteMessagesForChat,
  estimateStoredBytes,
  loadEncryptedMessages,
  saveEncryptedMessage
} from "./db/messageDb";
import {
  ensureNotificationPermission,
  notifyDesktop
} from "./services/notifications";
import { readDebugMode, writeAppLog } from "./services/tauriBridge";
import {
  addReaction,
  appendMessage,
  createDirectChat,
  createGroupChat,
  deleteMessage,
  editMessage,
  replaceChatMessages,
  setMessageStatus,
  setTypingIndicator
} from "./store/chatsSlice";
import { useAppDispatch, useAppSelector } from "./store/hooks";
import {
  setBandwidthLimitKbps,
  setDebugMode,
  setNotificationsEnabled,
  setSoundEnabled
} from "./store/settingsSlice";
import type { ChatMessage, MessageKind } from "./types";

const DEFAULT_HISTORY_WINDOW = 40;
const HISTORY_WINDOW_STEP = 25;

type ActiveView = "chats" | "settings";

function loadIdentityFromStorage(): Identity | null {
  const raw = localStorage.getItem("p2p.identity");
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Identity;
    if (!parsed.privateKey || !parsed.publicKey || !parsed.userId) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export default function App(): JSX.Element {
  const dispatch = useAppDispatch();
  const chats = useAppSelector((state) => state.chats.chats);
  const lastError = useAppSelector((state) => state.chats.lastError);
  const settings = useAppSelector((state) => state.settings);

  const [identity, setIdentity] = useState<Identity | null>(null);
  const [nickname, setNickname] = useState("anon");
  const [activeView, setActiveView] = useState<ActiveView>("chats");
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [ownInviteLink, setOwnInviteLink] = useState("");
  const [visibleCountByChat, setVisibleCountByChat] = useState<Record<string, number>>({});
  const [transferByChat, setTransferByChat] = useState<Record<string, number>>({});
  const [dbUsageBytes, setDbUsageBytes] = useState(0);
  const [connectionLostChatId, setConnectionLostChatId] = useState<string | null>(null);

  const activeChat = useMemo(
    () => chats.find((chat) => chat.id === activeChatId) ?? null,
    [activeChatId, chats]
  );

  const visibleMessages = useMemo(() => {
    if (!activeChat) {
      return [];
    }

    const visibleCount = visibleCountByChat[activeChat.id] ?? DEFAULT_HISTORY_WINDOW;
    return activeChat.messages.slice(Math.max(0, activeChat.messages.length - visibleCount));
  }, [activeChat, visibleCountByChat]);

  useEffect(() => {
    const storedIdentity = loadIdentityFromStorage();
    const storedNickname = localStorage.getItem("p2p.nickname");

    setIdentity(storedIdentity ?? generateIdentity());
    if (storedNickname) {
      setNickname(storedNickname);
    }
  }, []);

  useEffect(() => {
    if (!identity) {
      return;
    }

    localStorage.setItem("p2p.identity", JSON.stringify(identity));
  }, [identity]);

  useEffect(() => {
    localStorage.setItem("p2p.nickname", nickname);
  }, [nickname]);

  useEffect(() => {
    if (!identity) {
      return;
    }

    setOwnInviteLink(
      encodeInvite({
        userId: identity.userId,
        nickname,
        publicKey: identity.publicKey,
        signal: {
          protocol: "webrtc-manual",
          ipv4: true,
          ipv6: true
        },
        issuedAt: Date.now()
      })
    );
  }, [identity, nickname]);

  useEffect(() => {
    if (!identity || chats.length > 0) {
      return;
    }

    const initialChatId = "self-chat";
    dispatch(
      createGroupChat({
        id: initialChatId,
        title: "Личный зашифрованный чат",
        participants: [identity.userId]
      })
    );
    setActiveChatId(initialChatId);
    setVisibleCountByChat({ [initialChatId]: DEFAULT_HISTORY_WINDOW });
  }, [chats.length, dispatch, identity]);

  useEffect(() => {
    if (!identity || !activeChatId) {
      return;
    }

    let cancelled = false;

    void loadEncryptedMessages(activeChatId)
      .then((records) => {
        if (cancelled) {
          return;
        }

        const restored: ChatMessage[] = records
          .map((record) => {
            try {
              const body = decryptMessage(
                {
                  nonce: record.nonce,
                  ciphertext: record.ciphertext
                } as EncryptedMessage,
                identity.privateKey,
                identity.publicKey
              );

              return {
                id: record.id,
                chatId: record.chatId,
                senderId: record.senderId,
                body,
                type: record.type,
                status: record.status,
                createdAt: record.createdAt,
                reactions: {}
              };
            } catch {
              return null;
            }
          })
          .filter((record): record is ChatMessage => record !== null);

        const localMessages = chats.find((chat) => chat.id === activeChatId)?.messages ?? [];
        const merged = synchronizeHistory(localMessages, restored);

        dispatch(
          replaceChatMessages({
            chatId: activeChatId,
            messages: merged
          })
        );
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [activeChatId, dispatch, identity]);

  useEffect(() => {
    void estimateStoredBytes().then(setDbUsageBytes).catch(() => setDbUsageBytes(0));
  }, [chats]);

  useEffect(() => {
    if (!settings.notificationsEnabled) {
      return;
    }

    void ensureNotificationPermission();
  }, [settings.notificationsEnabled]);

  useEffect(() => {
    void readDebugMode()
      .then((isDebug) => {
        dispatch(setDebugMode(isDebug));
      })
      .catch(() => undefined);
  }, [dispatch]);

  const persistMessage = async (message: ChatMessage): Promise<void> => {
    if (!identity) {
      return;
    }

    const encrypted = encryptMessage(message.body, identity.privateKey, identity.publicKey);
    await saveEncryptedMessage({
      id: message.id,
      chatId: message.chatId,
      senderId: message.senderId,
      type: message.type,
      nonce: encrypted.nonce,
      ciphertext: encrypted.ciphertext,
      createdAt: message.createdAt,
      status: message.status
    });

    const bytes = await estimateStoredBytes();
    setDbUsageBytes(bytes);
    await writeAppLog("info", `Persisted message ${message.id} in chat ${message.chatId}`);
  };

  const runStatusFlow = (chatId: string, messageId: string): void => {
    setTimeout(() => {
      dispatch(
        setMessageStatus({
          chatId,
          messageId,
          status: "delivered"
        })
      );
    }, 300);

    setTimeout(() => {
      dispatch(
        setMessageStatus({
          chatId,
          messageId,
          status: "read"
        })
      );
    }, 1000);
  };

  const handleCreateDirectFromInvite = (inviteLink: string): void => {
    if (!identity) {
      return;
    }

    try {
      const payload = decodeInvite(inviteLink);
      const chatId = `dm-${payload.userId}`;
      const exists = chats.some((chat) => chat.id === chatId);

      if (!exists) {
        dispatch(
          createDirectChat({
            id: chatId,
            title: payload.nickname,
            participants: [identity.userId, payload.userId]
          })
        );
      }

      setActiveChatId(chatId);
      setVisibleCountByChat((state) => ({
        ...state,
        [chatId]: state[chatId] ?? DEFAULT_HISTORY_WINDOW
      }));

      const systemMessage = createMessage({
        chatId,
        senderId: payload.userId,
        body: `${payload.nickname} подключился через invite`,
        type: "text"
      });

      dispatch(
        appendMessage({
          chatId,
          message: systemMessage
        })
      );

      void persistMessage(systemMessage);
      void writeAppLog("info", `Connected by invite with ${payload.userId}`);
    } catch (error) {
      void writeAppLog("warn", `Invite parsing failed: ${(error as Error).message}`);
      window.alert((error as Error).message);
    }
  };

  const handleCreateGroup = (participants: string[]): void => {
    if (!identity) {
      return;
    }

    const normalized = Array.from(new Set([identity.userId, ...participants]));

    try {
      assertGroupLimit(normalized.length);
    } catch (error) {
      window.alert((error as Error).message);
      return;
    }

    const chatId = `group-${uuidv4()}`;
    dispatch(
      createGroupChat({
        id: chatId,
        title: `Группа ${new Date().toLocaleTimeString()}`,
        participants: normalized
      })
    );
    void writeAppLog("info", `Created group chat ${chatId}`);

    setActiveChatId(chatId);
    setVisibleCountByChat((state) => ({
      ...state,
      [chatId]: DEFAULT_HISTORY_WINDOW
    }));
  };

  const handleSendText = (chatId: string, body: string): void => {
    if (!identity) {
      return;
    }

    const message = createMessage({
      chatId,
      senderId: identity.userId,
      body,
      type: "text"
    });

    dispatch(appendMessage({ chatId, message }));
    dispatch(setTypingIndicator({ chatId, userId: identity.userId, isTyping: false }));
    void writeAppLog("info", `Sent text message ${message.id} to ${chatId}`);

    runStatusFlow(chatId, message.id);
    void persistMessage(message);

    if (document.hidden && settings.notificationsEnabled) {
      void notifyDesktop("Новое сообщение", body, settings.soundEnabled);
    }
  };

  const handleSendFile = async (chatId: string, file: File): Promise<void> => {
    if (!identity) {
      return;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const chunks = chunkBuffer(bytes);
      const limiter = createRateLimiter(settings.bandwidthLimitKbps);

      for (let index = 0; index < chunks.length; index += 1) {
        await limiter(chunks[index].bytes.byteLength);
        setTransferByChat((state) => ({
          ...state,
          [chatId]: transferProgress(index + 1, chunks.length)
        }));
      }

      const messageType: MessageKind = file.type.startsWith("image/")
        ? "image"
        : file.type.startsWith("audio/")
          ? "audio"
          : "file";

      const fileMessage = createMessage({
        chatId,
        senderId: identity.userId,
        body: `Файл: ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`,
        type: messageType
      });

      dispatch(
        appendMessage({
          chatId,
          message: fileMessage
        })
      );
      void writeAppLog("info", `Transferred file ${file.name} to ${chatId}`);

      runStatusFlow(chatId, fileMessage.id);
      await persistMessage(fileMessage);
    } catch (error) {
      void writeAppLog("error", `File transfer failed: ${(error as Error).message}`);
      window.alert((error as Error).message);
    }
  };

  const handleTyping = (chatId: string, isTyping: boolean): void => {
    if (!identity) {
      return;
    }

    dispatch(
      setTypingIndicator({
        chatId,
        userId: identity.userId,
        isTyping
      })
    );
  };

  const handleLoadOlder = (chatId: string): void => {
    setVisibleCountByChat((state) => ({
      ...state,
      [chatId]: Math.min(
        MAX_MESSAGES_PER_CHAT,
        (state[chatId] ?? DEFAULT_HISTORY_WINDOW) + HISTORY_WINDOW_STEP
      )
    }));
  };

  const handleReact = (chatId: string, messageId: string, emoji: string): void => {
    if (!identity) {
      return;
    }

    dispatch(
      addReaction({
        chatId,
        messageId,
        emoji,
        userId: identity.userId
      })
    );
    void writeAppLog("info", `Added reaction ${emoji} to ${messageId}`);
  };

  const handleEdit = (chatId: string, messageId: string, body: string): void => {
    dispatch(
      editMessage({
        chatId,
        messageId,
        body
      })
    );
    void writeAppLog("info", `Edited message ${messageId}`);
  };

  const handleDelete = (chatId: string, messageId: string): void => {
    dispatch(
      deleteMessage({
        chatId,
        messageId
      })
    );
    void writeAppLog("warn", `Deleted message ${messageId}`);
  };

  const handleClearChatHistory = async (): Promise<void> => {
    if (!connectionLostChatId) {
      return;
    }

    await deleteMessagesForChat(connectionLostChatId);
    dispatch(
      replaceChatMessages({
        chatId: connectionLostChatId,
        messages: []
      })
    );
    void writeAppLog("warn", `Chat history cleared for ${connectionLostChatId}`);
    setConnectionLostChatId(null);

    const bytes = await estimateStoredBytes();
    setDbUsageBytes(bytes);
  };

  if (!identity) {
    return <div className="loading-screen">Инициализация identity...</div>;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-block">
          <h1>P2P Messenger</h1>
          <div className="brand-meta">WebRTC / E2EE / Tauri • Windows</div>
        </div>

        <div className="header-actions">
          <label className="nickname-field" htmlFor="nickname-input">
            Nickname
            <input
              id="nickname-input"
              className="text-input"
              value={nickname}
              onChange={(event) => setNickname(event.target.value || "anon")}
            />
          </label>

          <div className="view-switch">
            <button
              className={`action-btn ${activeView === "chats" ? "active-tab" : "secondary"}`}
              onClick={() => setActiveView("chats")}
            >
              Чаты
            </button>
            <button
              className={`action-btn ${
                activeView === "settings" ? "active-tab" : "secondary"
              }`}
              onClick={() => setActiveView("settings")}
            >
              Настройки
            </button>
          </div>
        </div>
      </header>

      <main className="app-content">
        <ChatList
          chats={chats}
          activeChatId={activeChatId}
          ownInviteLink={ownInviteLink}
          lastError={lastError}
          onSelectChat={setActiveChatId}
          onCreateDirectFromInvite={handleCreateDirectFromInvite}
          onCreateGroup={handleCreateGroup}
        />

        {activeView === "chats" ? (
          <ChatWindow
            chat={activeChat}
            currentUserId={identity.userId}
            visibleMessages={visibleMessages}
            transferPercent={transferByChat[activeChat?.id ?? ""] ?? 0}
            onSendText={handleSendText}
            onSendFile={handleSendFile}
            onTyping={handleTyping}
            onLoadOlder={handleLoadOlder}
            onSimulateConnectionLoss={setConnectionLostChatId}
            onReact={handleReact}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ) : (
          <SettingsPanel
            notificationsEnabled={settings.notificationsEnabled}
            soundEnabled={settings.soundEnabled}
            debugMode={settings.debugMode}
            bandwidthLimitKbps={settings.bandwidthLimitKbps}
            dbUsageBytes={dbUsageBytes}
            onToggleNotifications={(enabled) =>
              dispatch(setNotificationsEnabled(enabled))
            }
            onToggleSound={(enabled) => dispatch(setSoundEnabled(enabled))}
            onSetDebugMode={(enabled) => dispatch(setDebugMode(enabled))}
            onSetBandwidthLimit={(limit) => dispatch(setBandwidthLimitKbps(limit))}
          />
        )}
      </main>

      <footer className="app-footer">
        <span>ID: {identity.userId}</span>
        <span>Ограничение группы: {MAX_GROUP_MEMBERS}</span>
        <span>
          Сообщений в чате: {activeChat?.messages.length ?? 0}/{MAX_MESSAGES_PER_CHAT}
        </span>
      </footer>

      {connectionLostChatId ? (
        <div className="reconnect-modal">
          <div className="reconnect-card">
            <h3>Соединение потеряно</h3>
            <p>
              Вы можете создать новую invite-ссылку для переподключения или удалить
              историю чата.
            </p>
            <div className="reconnect-actions">
              <button
                className="action-btn"
                onClick={() => {
                  setOwnInviteLink(
                    encodeInvite({
                      userId: identity.userId,
                      nickname,
                      publicKey: identity.publicKey,
                      signal: {
                        protocol: "webrtc-manual",
                        refreshed: true,
                        ipv4: true,
                        ipv6: true
                      },
                      issuedAt: Date.now()
                    })
                  );
                  setConnectionLostChatId(null);
                }}
              >
                Новая invite ссылка
              </button>
              <button
                className="action-btn danger"
                onClick={() => {
                  void handleClearChatHistory();
                }}
              >
                Удалить историю
              </button>
              <button
                className="action-btn secondary"
                onClick={() => setConnectionLostChatId(null)}
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

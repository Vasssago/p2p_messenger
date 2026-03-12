import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

import type { Chat } from "../types";

interface ChatListProps {
  chats: Chat[];
  activeChatId: string | null;
  ownInviteLink: string;
  lastError: string | null;
  onSelectChat: (chatId: string) => void;
  onCreateDirectFromInvite: (inviteLink: string) => void;
  onCreateGroup: (participants: string[]) => void;
}

function normalizeParticipants(input: string): string[] {
  return input
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

export function ChatList(props: ChatListProps): JSX.Element {
  const [inviteInput, setInviteInput] = useState("");
  const [groupInput, setGroupInput] = useState("");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState("");

  useEffect(() => {
    if (!props.ownInviteLink) {
      setQrCodeDataUrl("");
      return;
    }

    void QRCode.toDataURL(props.ownInviteLink, {
      width: 180,
      margin: 1,
      color: {
        dark: "#00c6b3",
        light: "#081019"
      }
    })
      .then(setQrCodeDataUrl)
      .catch(() => setQrCodeDataUrl(""));
  }, [props.ownInviteLink]);

  const sortedChats = useMemo(
    () => [...props.chats].sort((left, right) => right.createdAt - left.createdAt),
    [props.chats]
  );

  return (
    <aside className="chat-list">
      <div className="panel-title">Чаты</div>
      <div className="panel-subtitle">Полностью децентрализованный P2P</div>

      <div className="invite-box">
        <label className="field-label" htmlFor="invite-link-input">
          Подключение по invite
        </label>
        <input
          id="invite-link-input"
          className="text-input"
          value={inviteInput}
          onChange={(event) => setInviteInput(event.target.value)}
          placeholder="Вставьте invite ссылку"
        />
        <button
          className="action-btn"
          onClick={() => {
            if (!inviteInput.trim()) {
              return;
            }

            props.onCreateDirectFromInvite(inviteInput.trim());
            setInviteInput("");
          }}
        >
          Подключиться
        </button>
      </div>

      <div className="invite-box">
        <label className="field-label" htmlFor="group-users-input">
          Создать группу (до 3 участников)
        </label>
        <input
          id="group-users-input"
          className="text-input"
          value={groupInput}
          onChange={(event) => setGroupInput(event.target.value)}
          placeholder="user-1,user-2"
        />
        <button
          className="action-btn secondary"
          onClick={() => {
            const participants = normalizeParticipants(groupInput);
            props.onCreateGroup(participants);
            setGroupInput("");
          }}
        >
          Новая группа
        </button>
      </div>

      <div className="own-invite">
        <div className="field-label">Ваш invite</div>
        <div className="invite-preview">{props.ownInviteLink || "Генерация..."}</div>
        {qrCodeDataUrl ? (
          <img className="invite-qr" src={qrCodeDataUrl} alt="Invite QR" />
        ) : null}
      </div>

      {props.lastError ? <div className="error-banner">{props.lastError}</div> : null}

      <div className="chat-items">
        {sortedChats.map((chat) => {
          const isActive = chat.id === props.activeChatId;
          const latest = chat.messages[chat.messages.length - 1];

          return (
            <button
              key={chat.id}
              className={`chat-item ${isActive ? "active" : ""}`}
              onClick={() => props.onSelectChat(chat.id)}
            >
              <div className="chat-name">{chat.title}</div>
              <div className="chat-meta">
                {chat.typingUserIds.length > 0
                  ? `Печатает: ${chat.typingUserIds.length}`
                  : latest
                    ? `${latest.type} • ${latest.status}`
                    : "Пока пусто"}
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

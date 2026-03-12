import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";

import type { Chat, ChatMessage } from "../types";

interface ChatWindowProps {
  chat: Chat | null;
  currentUserId: string | null;
  visibleMessages: ChatMessage[];
  transferPercent: number;
  onSendText: (chatId: string, message: string) => void;
  onSendFile: (chatId: string, file: File) => Promise<void>;
  onTyping: (chatId: string, isTyping: boolean) => void;
  onLoadOlder: (chatId: string) => void;
  onSimulateConnectionLoss: (chatId: string) => void;
  onReact: (chatId: string, messageId: string, emoji: string) => void;
  onEdit: (chatId: string, messageId: string, body: string) => void;
  onDelete: (chatId: string, messageId: string) => void;
}

export function ChatWindow(props: ChatWindowProps): JSX.Element {
  const [draft, setDraft] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft("");
  }, [props.chat?.id]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !props.chat) {
      return;
    }

    const handleScroll = (): void => {
      if (viewport.scrollTop < 36) {
        props.onLoadOlder(props.chat!.id);
      }
    };

    viewport.addEventListener("scroll", handleScroll);
    return () => viewport.removeEventListener("scroll", handleScroll);
  }, [props.chat, props.onLoadOlder]);

  if (!props.chat) {
    return (
      <section className="chat-window empty">
        <div className="empty-title">Выберите чат</div>
        <div className="empty-description">
          Создайте прямой диалог через invite или новую группу.
        </div>
      </section>
    );
  }

  const typingUsers = props.chat.typingUserIds.filter(
    (userId) => userId !== props.currentUserId
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) {
      return;
    }

    props.onSendText(props.chat!.id, text);
    setDraft("");
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>): Promise<void> => {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files.item(0);
    if (!file) {
      return;
    }

    await props.onSendFile(props.chat!.id, file);
  };

  return (
    <section className="chat-window">
      <header className="chat-header">
        <div>
          <div className="chat-title">{props.chat.title}</div>
          <div className="chat-participants">
            Участники: {props.chat.participants.join(", ")}
          </div>
        </div>
        <button
          className="action-btn danger"
          onClick={() => props.onSimulateConnectionLoss(props.chat!.id)}
        >
          Потеря соединения
        </button>
      </header>

      <div
        ref={viewportRef}
        className={`message-stream ${isDragging ? "drag-over" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          void handleDrop(event);
        }}
      >
        <div className="lazy-hint">Прокрутите вверх для lazy loading</div>

        {props.visibleMessages.map((message) => {
          const isOwn = message.senderId === props.currentUserId;

          return (
            <article key={message.id} className={`message-item ${isOwn ? "own" : "peer"}`}>
              <div className="message-header">
                <span>{message.senderId}</span>
                <span>{new Date(message.createdAt).toLocaleTimeString()}</span>
              </div>
              <div className="message-body">{message.body}</div>
              <div className="message-footer">
                <span>{message.type}</span>
                <span>{message.status}</span>
              </div>
              <div className="message-actions">
                <button
                  className="mini-btn"
                  onClick={() => props.onReact(props.chat!.id, message.id, "👍")}
                >
                  👍
                </button>
                <button
                  className="mini-btn"
                  onClick={() => {
                    const nextBody = window.prompt("Редактировать сообщение", message.body);
                    if (nextBody === null) {
                      return;
                    }

                    props.onEdit(props.chat!.id, message.id, nextBody);
                  }}
                >
                  Edit
                </button>
                <button
                  className="mini-btn danger"
                  onClick={() => props.onDelete(props.chat!.id, message.id)}
                >
                  Delete
                </button>
              </div>
              {Object.keys(message.reactions).length > 0 ? (
                <div className="reaction-row">
                  {Object.entries(message.reactions).map(([emoji, users]) => (
                    <span key={emoji} className="reaction-chip">
                      {emoji} {users.length}
                    </span>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}

        {typingUsers.length > 0 ? (
          <div className="typing-indicator">
            {typingUsers.join(", ")} печатает...
          </div>
        ) : null}
      </div>

      <div className="transfer-row">
        <div className="transfer-label">Передача файлов: {props.transferPercent}%</div>
        <div className="transfer-bar">
          <span style={{ width: `${props.transferPercent}%` }} />
        </div>
      </div>

      <form className="message-form" onSubmit={handleSubmit}>
        <input
          className="text-input"
          value={draft}
          placeholder="Введите сообщение"
          onChange={(event) => {
            const value = event.target.value;
            setDraft(value);
            props.onTyping(props.chat!.id, value.trim().length > 0);
          }}
        />
        <button className="action-btn" type="submit">
          Отправить
        </button>
      </form>
    </section>
  );
}

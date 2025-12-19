import React, { useEffect, useState, useRef } from "react";
import WebSocketService from "../services/WebSocketService";
import { ChatService } from "../services/ChatService";
import type { Chat, User } from "../services/ChatService";
import { useNavigate } from "react-router-dom";

export default function ChatListPage() {
  const navigate = useNavigate();

  const [chats, setChats] = useState<Chat[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [creatingChat, setCreatingChat] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  async function loadChats() {
    const list = await ChatService.fetchChats();
    setChats(list);
    setLoading(false);
  }

  async function searchUsers(q: string) {
    if (!q.trim()) {
      setUsers([]);
      return;
    }

    setSearchingUsers(true);
    const found = await ChatService.searchUsers(q);

    const existingIds = new Set<number>();
    chats.forEach((c) => {
      if (c.chat_type === "private") {
      }
    });

    setUsers(found);
    setSearchingUsers(false);
  }

  async function handleUserClick(user: User) {
    if (creatingChat) return;
    setCreatingChat(true);

    const existing = chats.find(
      (c) =>
        c.chat_type === "private" &&
        c.chat_name &&
        c.chat_name.toLowerCase() === (user.display_name || "").toLowerCase()
    );

    if (existing) {
      navigate(`/chat?id=${existing.chat_id}&chatName=${existing.chat_name}`);
      return;
    }

    try {
      const newChat = await ChatService.createPrivateChat(user.id);

      setChats((prev) => [newChat, ...prev]);

      navigate(
        `/chat?id=${newChat.chat_id}&chatName=${encodeURIComponent(
          newChat.chat_name || "Чат"
        )}`
      );
    } catch (e) {
      alert("Не удалось создать чат");
    } finally {
      setCreatingChat(false);
    }
  }

  function cancelSearch() {
    setSearch("");
    setUsers([]);
    inputRef.current?.blur();
  }

  useEffect(() => {
    loadChats();

    WebSocketService.connect();
    const sub = WebSocketService.stream((e) => {
      if (e.type === "chat_updated") loadChats();
    });

    return () => sub.unsubscribe();
  }, []);

  useEffect(() => {
    if (!search.trim()) {
      setUsers([]);
      return;
    }
    searchUsers(search);
  }, [search]);

  const chatFiltered = chats.filter((c) =>
    c.chat_name.toLowerCase().includes(search.toLowerCase())
  );

  chatFiltered.sort((a, b) => {
    const ta = new Date(a.last_message_timestamp || 0).getTime();
    const tb = new Date(b.last_message_timestamp || 0).getTime();
    return tb - ta;
  });

  return (
    <div style={{ padding: 20, position: "relative" }}>
      <h2>Список чатов</h2>

      {/* SEARCH FIELD */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <input
          ref={inputRef}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Поиск по чатам и пользователям..."
          style={{ flex: 1, padding: 10 }}
        />

        {(search || document.activeElement === inputRef.current) && (
          <button onClick={cancelSearch}>Отмена</button>
        )}
      </div>

      {searchingUsers && (
        <div style={{ position: "absolute", right: 20, top: 80 }}>
          Загрузка...
        </div>
      )}

      {creatingChat && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
          }}
        >
          Создание чата…
        </div>
      )}

      {/* CHATS LIST */}
      {loading ? (
        <p>Загрузка...</p>
      ) : (
        <>
          {chatFiltered.length > 0 && (
            <>
              <h3>Чаты</h3>
              <ul>
                {chatFiltered.map((c) => (
                  <li
                    key={c.chat_id}
                    style={{ marginBottom: 10, cursor: "pointer" }}
                    onClick={() =>
                      navigate(
                        `/chat?id=${c.chat_id}&chatName=${encodeURIComponent(
                          c.chat_name
                        )}`
                      )
                    }
                  >
                    <strong>{c.chat_name}</strong> ({c.chat_type})
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* USERS LIST */}
          {users.length > 0 && (
            <>
              <h3>Пользователи</h3>
              <ul>
                {users.map((u) => (
                  <li
                    key={u.id}
                    onClick={() => handleUserClick(u)}
                    style={{ cursor: "pointer", marginBottom: 10 }}
                  >
                    <strong>{u.display_name || u.username}</strong>{" "}
                    {u.email ? `(${u.email})` : ""}
                  </li>
                ))}
              </ul>
            </>
          )}

          {users.length === 0 &&
            search &&
            chatFiltered.length === 0 &&
            !searchingUsers && <p>Ничего не найдено</p>}
        </>
      )}
    </div>
  );
}

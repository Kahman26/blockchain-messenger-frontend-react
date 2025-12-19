import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import WebSocketService from "../services/WebSocketService";
import { Storage } from "../services/storage";
import {
  decryptMessagesBatch,
  encryptForPublicKey,
  signMessageWithPrivateKey,
} from "../utils/messageCrypto";

interface Member {
  id: number;
  public_key?: string;
  username?: string;
  display_name?: string;
}

interface DecryptedMessage {
  from_user_id: number | null;
  content: string;
  timestamp: string | null;
  verified: boolean;
  raw: any;
}

const baseUrl = `http://${import.meta.env.VITE_API_URL || "localhost:8000"}`;

export default function ChatPage() {
  const { id } = useParams(); 
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const chatId = id ? parseInt(id, 10) : parseInt(params.get("chatId") || "", 10);
  const chatName = params.get("chatName") || "Чат";

  const [members, setMembers] = useState<Member[]>([]);
  const [messages, setMessages] = useState<DecryptedMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [sending, setSending] = useState<boolean>(false);
  const [input, setInput] = useState<string>("");
  const [privateKeyPem, setPrivateKeyPem] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    (async () => {
      const email = Storage.read("current_email");
      const priv = email ? Storage.read(`private_key_${email}`) : null;
      const uidStr = Storage.read("user_id");
      setPrivateKeyPem(priv);
      setCurrentUserId(uidStr ? parseInt(uidStr, 10) : null);

      if (!chatId) {
        alert("Неверный chat id");
        navigate("/chats");
        return;
      }

      await loadMembers();
      await loadMessages(priv);
      setLoading(false);

      WebSocketService.connect();
      WebSocketService.stream((data: any) => {
        if (data.chat_id === chatId && (data.type === "message" || data.type === "chat_updated")) {
          loadMessages(priv);
        }
      });
    })();

  }, [id]);

  async function loadMembers() {
    try {
      const token = Storage.read("access_token");
      const res = await axios.get(`${baseUrl}/chats/${chatId}/members`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMembers(res.data.members || []);
    } catch (e) {
      console.error("loadMembers error", e);
      setMembers([]);
    }
  }

  async function loadMessages(privKeyPem: string | null) {
    try {
      const token = Storage.read("access_token");
      const res = await axios.get(`${baseUrl}/chats/${chatId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const raw = res.data.messages || [];

      if (!privKeyPem) {
        const mapped = raw.map((r: any) => ({
          from_user_id: r.from_user_id ?? null,
          content: r.content ?? "[Не расшифровано]",
          timestamp: r.timestamp ?? r.created_at ?? null,
          verified: false,
          raw: r,
        }));
        setMessages(mapped);
        return;
      }

      const dec = await decryptMessagesBatch(raw, privKeyPem, members);
      const normalized = dec.map((d: any) => ({
        ...d,
        timestamp: d.timestamp,
      }));
      setMessages(normalized);
      setTimeout(() => scrollToBottom(), 100);
    } catch (e) {
      console.error("loadMessages error", e);
      setMessages([]);
    }
  }

  function scrollToBottom() {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }

  async function handleSend() {
    const text = input.trim();
    if (!text || sending) return;
    if (!privateKeyPem) {
      alert("Приватный ключ не найден. Восстановите ключ, чтобы отправлять сообщения.");
      return;
    }

    setSending(true);

    try {
      const receivers = members.filter((m) => m.id != null && m.public_key).map((m) => ({
        id: m.id,
        public_key: m.public_key!,
      }));

      const signature = await signMessageWithPrivateKey(privateKeyPem, text);

      const payload = [];
      for (const r of receivers) {
        try {
          const encrypted = await encryptForPublicKey(r.public_key!, text);
          payload.push({
            receiver_id: r.id,
            encrypted_message: encrypted,
            signature,
          });
        } catch (e) {
          console.warn("encryptForPublicKey failed for", r.id, e);
        }
      }

      const newMsg: DecryptedMessage = {
        from_user_id: currentUserId,
        content: text,
        timestamp: new Date().toISOString(),
        verified: true,
        raw: { optimistic: true },
      };
      setMessages((prev) => [...prev, newMsg]);
      setInput("");
      setTimeout(() => scrollToBottom(), 50);

      const token = Storage.read("access_token");
      await axios.post(
        `${baseUrl}/chats/${chatId}/send`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await loadMessages(privateKeyPem);
    } catch (e) {
      console.error("send error", e);
      alert("Ошибка отправки сообщения");
    } finally {
      setSending(false);
    }
  }

  const renderMessage = (m: DecryptedMessage, idx: number) => {
    const isMe = m.from_user_id === currentUserId;
    const time = m.timestamp ? new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
    return (
      <div
        key={idx}
        style={{
          display: "flex",
          justifyContent: isMe ? "flex-end" : "flex-start",
          padding: "6px 8px",
        }}
      >
        <div style={{
          maxWidth: "75%",
          background: isMe ? "#dbeafe" : "#f3f4f6",
          padding: 10,
          borderRadius: 10,
        }}>
          <div style={{ whiteSpace: "pre-wrap" }}>{m.content}</div>
          <div style={{ fontSize: 12, color: "#555", marginTop: 6, textAlign: "right" }}>
            {time} {m.verified ? "✓" : ""}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ maxWidth: 820, margin: "20px auto", display: "flex", flexDirection: "column", height: "80vh" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>{chatName}</h3>
        <div>
          <button onClick={() => navigate("/chats")}>Назад</button>
        </div>
      </div>

      <div style={{ flex: 1, overflow: "auto", border: "1px solid #333", borderRadius: 8, padding: 8 }} ref={scrollRef}>
        {loading ? (
          <div style={{ padding: 20 }}>Загрузка...</div>
        ) : messages.length === 0 ? (
          <div style={{ padding: 20 }}>Нет сообщений</div>
        ) : (
          messages.map((m, i) => renderMessage(m, i))
        )}
      </div>

      <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Введите сообщение..."
          style={{ flex: 1, minHeight: 48, resize: "vertical", padding: 8 }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <button onClick={handleSend} disabled={sending || input.trim() === ""} style={{ padding: "8px 12px" }}>
            {sending ? "Отправка..." : "Отправить"}
          </button>
        </div>
      </div>
    </div>
  );
}

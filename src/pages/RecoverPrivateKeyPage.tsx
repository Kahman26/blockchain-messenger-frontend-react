import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Storage } from "../services/storage";
import { decryptPrivateKey } from "../utils/cryptoUtils";

export default function RecoverPrivateKeyPage() {
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const navigate = useNavigate();

  const [mnemonic, setMnemonic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onRecover = async () => {
    setLoading(true);
    setError(null);
    try {
      const encrypted = Storage.read(`encrypted_private_key_${email}`);
      if (!encrypted) {
        setError("Зашифрованный ключ не найден в локальном хранилище");
        setLoading(false);
        return;
      }

      const pem = await decryptPrivateKey(encrypted, mnemonic.trim());
      if (!pem || !pem.includes("PRIVATE KEY")) {
        setError("Неверная мнемоника или повреждённый ключ");
        setLoading(false);
        return;
      }

      await Storage.write(`private_key_${email}`, pem);
      Storage.delete(`encrypted_private_key_${email}`);

      navigate("/chats");
    } catch (err) {
      setError("Ошибка расшифровки: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 520, margin: "50px auto", textAlign: "center" }}>
      <h2>Восстановление ключа</h2>
      <p>Введите вашу мнемонику для расшифровки приватного ключа (для {email}):</p>

      <textarea
        rows={4}
        value={mnemonic}
        onChange={(e) => setMnemonic(e.target.value)}
        style={{ width: "100%", marginTop: 12, padding: 10 }}
      />

      {error && <div style={{ color: "red", marginTop: 10 }}>{error}</div>}

      <div style={{ marginTop: 16 }}>
        <button disabled={loading} onClick={onRecover}>
          {loading ? "Выполняется..." : "Восстановить"}
        </button>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Storage } from "../services/storage";
import { decryptPrivateKey } from "../utils/cryptoUtils";

export default function MnemonicRestorePage() {
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const encrypted = params.get("encrypted") || "";
  const navigate = useNavigate();

  const [mnemonic, setMnemonic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      if (!encrypted) {
        throw new Error("Нет зашифрованного ключа в параметрах");
      }

      const pem = await decryptPrivateKey(encrypted, mnemonic.trim());

      if (!pem || !pem.includes("PRIVATE KEY")) {
        throw new Error("Неверная мнемоника или повреждённый ключ");
      }

      Storage.write(`private_key_${email}`, pem);

      const jwtTemp = Storage.read("jwt_not_confirmed");
      const refreshTemp = Storage.read("refresh_token");

      if (jwtTemp && refreshTemp) {
        Storage.write("access_token", jwtTemp);
        Storage.write("refresh_token", refreshTemp);
      }

      Storage.delete(`encrypted_private_key_${email}`);
      Storage.delete("jwt_not_confirmed");

      navigate("/chats");
    } catch (err) {
      setError("Ошибка: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 520, margin: "50px auto", textAlign: "center" }}>
      <h2>Восстановление ключа</h2>
      <p>Введите мнемонику для расшифровки приватного ключа (для {email}):</p>

      <textarea
        rows={4}
        value={mnemonic}
        onChange={(e) => setMnemonic(e.target.value)}
        placeholder="например: apple flower hero ..."
        style={{ width: "100%", marginTop: 12, padding: 10 }}
      />

      {error && <div style={{ color: "red", marginTop: 10 }}>{error}</div>}

      <div style={{ marginTop: 16 }}>
        <button disabled={loading} onClick={onSubmit}>
          {loading ? "Расшифровка..." : "Расшифровать и продолжить"}
        </button>
      </div>
    </div>
  );
}

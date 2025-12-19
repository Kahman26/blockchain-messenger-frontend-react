import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "../services/authService";
import { Storage } from "../services/storage";

export default function ConfirmEmailPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const email = params.get("email") || "";

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setLoading(true);
    setError(null);

    const success = await authService.confirmEmail(email, code.trim());

    setLoading(false);

    if (success) {
      const mnemonic = Storage.read(`mnemonic_${email}`);
      const encryptedKey = Storage.read(`encrypted_private_key_${email}`);

      if (!mnemonic || !encryptedKey) {
        setError("Ошибка: не найден ключ или мнемоника");
        return;
      }

      navigate(
        `/download-key-file?email=${encodeURIComponent(email)}&mnemonic=${encodeURIComponent(
          mnemonic
        )}&encrypted=${encodeURIComponent(encryptedKey)}`
      );
    } else {
      setError("Неверный код");
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: "50px auto" }}>
      <h2>Подтвердите почту</h2>

      <p>Мы отправили код на <b>{email}</b></p>

      <input
        type="text"
        placeholder="Код"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        style={{ width: "100%", padding: 10, marginTop: 10 }}
      />

      {error && <p style={{ color: "red" }}>{error}</p>}

      <button
        disabled={loading}
        onClick={handleConfirm}
        style={{ width: "100%", marginTop: 15 }}
      >
        {loading ? "Загрузка..." : "Подтвердить"}
      </button>
    </div>
  );
}
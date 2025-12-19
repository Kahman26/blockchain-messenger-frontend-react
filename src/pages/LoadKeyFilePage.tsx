import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import pako from "pako";

export default function LoadKeyFilePage() {
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setMessage(null);

    try {
      if (!file.name.toLowerCase().endsWith(".e2e")) {
        throw new Error("Неверное расширение файла. Ожидается .e2e");
      }

      const text = await file.text();
      const data = JSON.parse(text);

      if (data.type !== "e2e_key_file" || !data.compressed_key) {
        throw new Error("Недопустимый формат файла");
      }

      const compressed = Uint8Array.from(atob(data.compressed_key), c => c.charCodeAt(0));
      const decompressed = pako.inflate(compressed);
      const encryptedBase64 = btoa(String.fromCharCode(...decompressed));

      navigate(
        `/mnemonic-restore?email=${encodeURIComponent(email)}&encrypted=${encodeURIComponent(
          encryptedBase64
        )}`
      );
    } catch (err) {
      setMessage("Ошибка: " + (err as Error).message);
    } finally {
      setLoading(false);
      (e.target as HTMLInputElement).value = "";
    }
  };

  return (
    <div style={{ maxWidth: 520, margin: "50px auto", textAlign: "center" }}>
      <h2>Загрузите файл ключа</h2>
      <p>Выберите файл `.e2e`, полученный при регистрации.</p>

      <input
        type="file"
        accept=".e2e,application/json"
        onChange={onFileChange}
        style={{ marginTop: 20 }}
      />

      <div style={{ marginTop: 20 }}>
        {loading ? <div>Обработка...</div> : null}
        {message && <div style={{ color: message.startsWith("Ошибка") ? "red" : "green" }}>{message}</div>}
      </div>
    </div>
  );
}

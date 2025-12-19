import { useNavigate, useSearchParams } from "react-router-dom";
import { useState } from "react";
import pako from "pako";

export default function DownloadKeyFilePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const email = params.get("email") || "";
  const encryptedKey = params.get("encrypted") || "";
  const mnemonic = params.get("mnemonic") || "";

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleDownload = async () => {
    try {
      setLoading(true);
      setMessage(null);

      const decoded = Uint8Array.from(atob(encryptedKey), c => c.charCodeAt(0));

      const compressed = pako.deflate(decoded);

      const contentObj = {
        type: "e2e_key_file",
        version: "1",
        email,
        compressed_key: btoa(String.fromCharCode(...compressed)),
      };

      const contentStr = JSON.stringify(contentObj, null, 2);

      const blob = new Blob([contentStr], { type: "application/json" });

      const filename = `private_key_${Date.now()}.e2e`;
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      setMessage(`Файл сохранён: ${filename}`);

      setTimeout(() => {
        navigate(`/show-mnemonic?mnemonic=${encodeURIComponent(mnemonic)}`);
      }, 700);
    } catch (e) {
      setMessage("Ошибка при сохранении файла: " + (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 450, margin: "50px auto", textAlign: "center" }}>
      <h2>Сохраните ключ</h2>

      <p style={{ marginTop: 10 }}>
        Скачайте файл восстановления и храните его в надёжном месте.<br />
        Он потребуется при входе в аккаунт.
      </p>

      <button
        onClick={handleDownload}
        disabled={loading}
        style={{
          marginTop: 20,
          padding: "10px 20px",
          fontSize: 16,
          cursor: "pointer",
        }}
      >
        {loading ? "Создание файла..." : "Скачать файл ключа"}
      </button>

      {message && (
        <p style={{ marginTop: 15, color: message.startsWith("Ошибка") ? "red" : "lime" }}>
          {message}
        </p>
      )}
    </div>
  );
}

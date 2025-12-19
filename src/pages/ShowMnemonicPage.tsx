import { useNavigate, useSearchParams } from "react-router-dom";

export default function ShowMnemonicPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const mnemonic = params.get("mnemonic") || "";

  return (
    <div style={{ maxWidth: 450, margin: "50px auto", textAlign: "center" }}>
      <h2>Секретная фраза</h2>

      <p style={{ marginTop: 10 }}>
        Запишите эту кодовую фразу и храните её в надёжном месте.
        Она нужна для восстановления доступа.
      </p>

      <pre
        style={{
          marginTop: 20,
          padding: 15,
          background: "#1a1a1a",
          color: "#fff",
          borderRadius: 8,
          fontSize: 18,
          letterSpacing: 1.5,
          whiteSpace: "pre-wrap",
          textAlign: "center",
        }}
      >
        {mnemonic}
      </pre>

      <button
        onClick={() => navigate("/")}
        style={{
          marginTop: 30,
          padding: "10px 20px",
          fontSize: 16,
          cursor: "pointer",
        }}
      >
        Я записал. Перейти ко входу
      </button>
    </div>
  );
}

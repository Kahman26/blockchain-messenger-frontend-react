import { useNavigate, useSearchParams } from "react-router-dom";

export default function SelectRestoreMethodPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get("email") || "";

  return (
    <div style={{ maxWidth: 480, margin: "50px auto", textAlign: "center" }}>
      <h2>Восстановление доступа</h2>

      <p style={{ marginTop: 10 }}>
        Выберите способ восстановления доступа к аккаунту: <b>{email}</b>
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 24 }}>
        <button
          onClick={() => {
            // пока заглушка
            alert("Функция пока не реализована");
          }}
        >
          Ввести код с другого устройства
        </button>

        <button
          onClick={() => navigate(`/load-key?email=${encodeURIComponent(email)}`)}
        >
          Использовать файл + мнемонику
        </button>

        <button
          onClick={() => navigate(`/recover-key?email=${encodeURIComponent(email)}`)}
        >
          Ввести мнемонику (если ключ уже сохранён)
        </button>
      </div>
    </div>
  );
}

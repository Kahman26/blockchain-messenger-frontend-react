import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/authService";
import { Storage } from "../services/storage";

export default function LoginPage() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const handleLogin = async () => {
    setLoading(true);
    setError(null);

    const success = await authService.login(email.trim(), password);
    setLoading(false);

    if (!success) {
      setError("Неверный email или пароль");
      return;
    }

    const existingKey = Storage.read(`private_key_${email}`);
    const accessTemp = Storage.read("jwt_not_confirmed");
    const refreshTemp = Storage.read("refresh_token");

    if (existingKey) {
      if (accessTemp && refreshTemp) {
        Storage.write("access_token", accessTemp);
        Storage.write("refresh_token", refreshTemp);
      }

      Storage.delete("jwt_not_confirmed");

      navigate("/chats");
    } else {
      navigate(`/restore?email=${email}`);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: "50px auto" }}>
      <h2>Вход</h2>

      <input
        type="text"
        placeholder="Email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        style={{ width: "100%", padding: 10, marginBottom: 10 }}
      />

      <input
        type="password"
        placeholder="Пароль"
        value={password}
        onChange={e => setPassword(e.target.value)}
        style={{ width: "100%", padding: 10, marginBottom: 10 }}
      />

      {error && <p style={{ color: "red" }}>{error}</p>}

      <button
        onClick={handleLogin}
        disabled={loading}
        style={{
          width: "100%",
          padding: 10,
          background: "black",
          color: "white",
          cursor: "pointer"
        }}
      >
        {loading ? "Загрузка..." : "Войти"}
      </button>

      <div style={{ marginTop: 15 }}>
        <button
          onClick={() => navigate("/register")}
          style={{ width: "100%", padding: 10 }}
        >
          Нет аккаунта? Зарегистрироваться
        </button>

        <button
          onClick={() => navigate("/forgot")}
          style={{ width: "100%", padding: 10 }}
        >
          Забыли пароль?
        </button>
      </div>
    </div>
  );
}

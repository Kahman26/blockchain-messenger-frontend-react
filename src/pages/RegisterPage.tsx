import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { generateRSAKeyPair, generateMnemonic12, encryptPrivateKey } from '../utils/cryptoUtils';
import { Storage } from '../services/storage';

export default function RegisterPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    setLoading(true);
    setError(null);

    try {
      const keys = await generateRSAKeyPair();
      const mnemonic = generateMnemonic12();
      const encryptedPrivateKey = await encryptPrivateKey(keys.privateKey, mnemonic);

      await Storage.write(`private_key_${email}`, keys.privateKey);
      await Storage.write(`encrypted_private_key_${email}`, encryptedPrivateKey);
      await Storage.write(`mnemonic_${email}`, mnemonic);
      await Storage.write('current_email', email);


      const success = await authService.register({
        email,
        password,
        username,
        phoneNumber: phone,
        publicKey: keys.publicKey,
      });

      setLoading(false);
      if (success) {
        navigate(`/confirm-email?email=${encodeURIComponent(email)}`);
      } else {
        setError('Ошибка при регистрации');
      }
    } catch (e) {
      setLoading(false);
      setError("Ошибка: " + (e as Error).message);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto mt-10 p-6 bg-white rounded-2xl shadow">
      <h2 className="text-2xl font-semibold mb-4 text-center">Регистрация</h2>

      <div className="flex flex-col gap-4">
        <input
          type="email"
          placeholder="Email"
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="text"
          placeholder="Логин"
          className="input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          type="text"
          placeholder="Номер телефона"
          className="input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          type="password"
          placeholder="Пароль"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

        <button
          disabled={loading}
          onClick={handleRegister}
          className="btn-primary w-full"
        >
          {loading ? 'Загрузка...' : 'Зарегистрироваться'}
        </button>
      </div>
    </div>
  );
}

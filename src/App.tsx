// src/App.tsx

import { BrowserRouter, Routes, Route } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import SelectRestoreMethodPage from "./pages/SelectRestoreMethodPage";
import LoadKeyFilePage from "./pages/LoadKeyFilePage";
import RecoverPrivateKeyPage from "./pages/RecoverPrivateKeyPage";
import MnemonicRestorePage from "./pages/MnemonicRestorePage";
import ChatListPage from "./pages/ChatListPage";
import ConfirmEmailPage from "./pages/ConfirmEmailPage";
import DownloadKeyFilePage from "./pages/DownloadKeyFilePage.tsx";
import ShowMnemonicPage from "./pages/ShowMnemonicPage";


export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot" element={<ForgotPasswordPage />} />
        <Route path="/restore" element={<SelectRestoreMethodPage />} />
        <Route path="/load-key" element={<LoadKeyFilePage />} />
        <Route path="/recover-key" element={<RecoverPrivateKeyPage />} />
        <Route path="/mnemonic-restore" element={<MnemonicRestorePage />} />
        <Route path="/chats" element={<ChatListPage />} />
        <Route path="/confirm-email" element={<ConfirmEmailPage />} />
        <Route path="/download-key-file" element={<DownloadKeyFilePage />} />
        <Route path="/show-mnemonic" element={<ShowMnemonicPage />} />
      </Routes>
    </BrowserRouter>
  );
}

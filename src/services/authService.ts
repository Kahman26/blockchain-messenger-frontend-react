import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import { Storage } from "./storage";
import type { LoginResponse } from "../types/Auth";

const baseUrl = `http://${import.meta.env.VITE_API_URL || "localhost:8000"}`;

export const authService = {
  async login(email: string, password: string): Promise<boolean> {
    try {
      const deviceId = uuidv4();

      const response = await axios.post<LoginResponse>(`${baseUrl}/auth/login`, {
        email,
        password,
        device_id: deviceId,
      });

      const token = response.data.access_token;
      const refresh = response.data.refresh_token;
      const userId = response.data.user_id;

      if (token && refresh) {
        Storage.write("jwt_not_confirmed", token);
        Storage.write("refresh_token", refresh);
        Storage.write("device_id", deviceId);
        Storage.write("current_email", email);

        if (userId) Storage.write("user_id", String(userId));

        return true;
      }

      return false;
    } catch (err) {
      console.error("Login error", err);
      return false;
    }
  },

  async logout(): Promise<boolean> {
    try {
      const refresh = Storage.read("refresh_token");

      if (refresh) {
        await axios.post(`${baseUrl}/auth/logout`, { refresh_token: refresh });
      }

      Storage.deleteAll();
      return true;
    } catch (err) {
      console.error("Logout error", err);
      return false;
    }
  },

  async isLoggedIn(): Promise<boolean> {
    return Storage.read("access_token") !== null;
  },

  async register(params: {
    email: string;
    password: string;
    username: string;
    phoneNumber: string;
    publicKey: string;
  }): Promise<boolean> {
    try {
      const res = await axios.post(`${baseUrl}/auth/register`, {
        email: params.email,
        password: params.password,
        username: params.username,
        phone_number: params.phoneNumber,
        public_key: params.publicKey,
      });

      return res.status === 200;
    } catch (e) {
      console.log("Registration error:", e);
      return false;
    }
  },

  async confirmEmail(email: string, code: string): Promise<boolean> {
    try {
      const res = await axios.post(`${baseUrl}/auth/confirm-email`, {
        email,
        code,
      });

      return res.status === 200;
    } catch (e) {
      console.error("Confirm email error:", e);
      return false;
    }
  },


  async requestPasswordResetCode(email: string): Promise<boolean> {
    try {
      const res = await axios.post(`${baseUrl}/auth/request-verification`, {
        email,
      });
      return res.status === 200;
    } catch (e) {
      console.error("Request reset code error:", e);
      return false;
    }
  },


  async resetPassword(email: string, code: string, newPassword: string): Promise<boolean> {
    try {
      const res = await axios.post(`${baseUrl}/auth/reset-password`, {
        email,
        code,
        new_password: newPassword,
      });
      return res.status === 200;
    } catch (e) {
      console.error("Reset password error:", e);
      return false;
    }
  },


  async refreshTokens(): Promise<boolean> {
    try {
      const refresh = Storage.read("refresh_token");
      const deviceId = Storage.read("device_id");

      if (!refresh) return false;

      const res = await axios.post(`${baseUrl}/auth/refresh`, {
        refresh_token: refresh,
        device_id: deviceId,
      });

      if (res.status === 200) {
        const newAccess = res.data.access_token as string | undefined;
        const newRefresh = res.data.refresh_token as string | undefined;
        if (newAccess) Storage.write("access_token", newAccess);
        if (newRefresh) Storage.write("refresh_token", newRefresh);
        return true;
      }

      return false;
    } catch (e) {
      console.error("Refresh token error:", e);
      return false;
    }
  },

  getAccessToken(): string | null {
    return Storage.read("access_token");
  },

  getRefreshToken(): string | null {
    return Storage.read("refresh_token");
  },

  clearTokens(): void {
    Storage.delete("access_token");
    Storage.delete("refresh_token");
    Storage.delete("jwt_not_confirmed");
  },
};

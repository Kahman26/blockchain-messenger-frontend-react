import axios from "axios";
import { Storage } from "./storage";

const baseUrl = `http://${import.meta.env.VITE_API_URL || "localhost:8000"}`;

export interface Chat {
  chat_id: number;
  chat_name: string;
  chat_type: string;
  last_message_timestamp?: string;
}

export interface User {
  id: number;
  email?: string;
  username?: string;
  display_name?: string;
  public_key?: string;
}

export const ChatService = {
  async fetchChats(): Promise<Chat[]> {
    try {
      const token = Storage.read("access_token");
      const res = await axios.get(`${baseUrl}/chats/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data.chats || [];
    } catch (e) {
      console.error("fetchChats error:", e);
      return [];
    }
  },

  async searchUsers(query: string): Promise<User[]> {
    try {
      const token = Storage.read("access_token");
      const res = await axios.get(`${baseUrl}/users/search`, {
        params: { q: query },
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data.users || [];
    } catch (e) {
      console.error("searchUsers error", e);
      return [];
    }
  },

  async createPrivateChat(userId: number) {
    try {
      const token = Storage.read("access_token");
      const resp = await axios.post(
        `${baseUrl}/chats/`,
        { chat_type: "private", other_user_id: userId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const chatId = resp.data.chat_id;

      const info = await axios.get(`${baseUrl}/chats/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return info.data;
    } catch (e) {
      console.error("createPrivateChat error", e);
      throw e;
    }
  },

  async fetchChatMembers(chatId: number) {
    const token = Storage.read("access_token");
    const res = await axios.get(`${baseUrl}/chats/${chatId}/members`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data.members || [];
  },
};

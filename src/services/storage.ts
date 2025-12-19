export const Storage = {
  write(key: string, value: string) {
    localStorage.setItem(key, value);
  },

  read(key: string): string | null {
    return localStorage.getItem(key);
  },

  delete(key: string) {
    localStorage.removeItem(key);
  },

  deleteAll() {
    localStorage.clear();
  }
};

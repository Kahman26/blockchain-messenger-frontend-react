export async function deriveKey(passphrase: string) {
  const encoder = new TextEncoder();
  const salt = encoder.encode("your_static_salt");

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations: 100000,
    },
    keyMaterial,
    { name: "AES-CBC", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptAES(text: string, passphrase: string) {
  const key = await deriveKey(passphrase);
  const iv = new Uint8Array(16); 

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-CBC", iv },
    key,
    new TextEncoder().encode(text)
  );

  return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
}

export async function decryptAES(encoded: string, passphrase: string) {
  const key = await deriveKey(passphrase);
  const iv = new Uint8Array(16);

  const data = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));

  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-CBC", iv },
    key,
    data
  );

  return new TextDecoder().decode(decrypted);
}

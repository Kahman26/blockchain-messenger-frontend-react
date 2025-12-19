import { generateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";

/** RSA key generation with WebCrypto */
export async function generateRSAKeyPair() {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"]
  );

  const privateKeyPem = await exportKeyToPem(keyPair.privateKey, "PRIVATE");
  const publicKeyPem = await exportKeyToPem(keyPair.publicKey, "PUBLIC");

  return { privateKey: privateKeyPem, publicKey: publicKeyPem };
}

/** Export CryptoKey to PEM format */
async function exportKeyToPem(key: CryptoKey, type: "PRIVATE" | "PUBLIC") {
  const exported = await crypto.subtle.exportKey(
    type === "PRIVATE" ? "pkcs8" : "spki",
    key
  );

  const exportedAsBase64 = btoa(
    String.fromCharCode(...new Uint8Array(exported))
  );

  const pem = `-----BEGIN ${type} KEY-----\n${exportedAsBase64}\n-----END ${type} KEY-----`;

  return pem;
}

/** Generate BIP39 mnemonic */
export function generateMnemonic12() {
  return generateMnemonic(wordlist);
}

/** Encrypt changes AES-CBC with PBKDF2-shared key */
import { encryptAES, decryptAES } from "./keyUtils";

export function encryptPrivateKey(privateKeyPem: string, passphrase: string) {
  return encryptAES(privateKeyPem, passphrase);
}

export function decryptPrivateKey(encrypted: string, passphrase: string) {
  return decryptAES(encrypted, passphrase);
}

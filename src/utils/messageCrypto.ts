function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----(BEGIN|END)[\w\s]+-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(b64);
  const len = binary.length;
  const buf = new Uint8Array(len);
  for (let i = 0; i < len; i++) buf[i] = binary.charCodeAt(i);
  return buf.buffer;
}

function b64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const len = binary.length;
  const arr = new Uint8Array(len); 
  for (let i = 0; i < len; i++) {
    arr[i] = binary.charCodeAt(i);
  }
  return arr;
}


function uint8ArrayToBase64(u8: Uint8Array) {
  let s = "";
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return btoa(s);
}

export async function importPublicKeyForEncryption(pem: string): Promise<CryptoKey> {
  const buf = pemToArrayBuffer(pem);
  return crypto.subtle.importKey("spki", buf, { name: "RSA-OAEP", hash: "SHA-256" }, true, ["encrypt"]);
}

export async function importPrivateKeyForDecryption(pem: string): Promise<CryptoKey> {
  const buf = pemToArrayBuffer(pem);
  return crypto.subtle.importKey("pkcs8", buf, { name: "RSA-OAEP", hash: "SHA-256" }, true, ["decrypt"]);
}

export async function importPublicKeyForVerify(pem: string): Promise<CryptoKey> {
  const buf = pemToArrayBuffer(pem);
  return crypto.subtle.importKey("spki", buf, { name: "RSA-PSS", hash: "SHA-256" }, true, ["verify"]);
}

export async function importPrivateKeyForSign(pem: string): Promise<CryptoKey> {
  const buf = pemToArrayBuffer(pem);
  return crypto.subtle.importKey("pkcs8", buf, { name: "RSA-PSS", hash: "SHA-256" }, true, ["sign"]);
}


export async function encryptForPublicKey(publicKeyPem: string, message: string): Promise<string> {
  const pub = await importPublicKeyForEncryption(publicKeyPem);
  const enc = new TextEncoder().encode(message);
  const cipher = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pub, enc);
  return uint8ArrayToBase64(new Uint8Array(cipher));
}


export async function signMessageWithPrivateKey(privateKeyPem: string, message: string): Promise<string> {
  const priv = await importPrivateKeyForSign(privateKeyPem);
  const data = new TextEncoder().encode(message);
  const sig = await crypto.subtle.sign({ name: "RSA-PSS", saltLength: 32 }, priv, data);
  return uint8ArrayToBase64(new Uint8Array(sig));
}


export async function decryptWithPrivateKey(privateKeyPem: string, cipherB64: string): Promise<string> {
  const priv = await importPrivateKeyForDecryption(privateKeyPem);
  const cipher = b64ToUint8Array(cipherB64);
  const plainBuf = await crypto.subtle.decrypt(
    { name: "RSA-OAEP" },
    priv,
    new Uint8Array(cipher).buffer 
  );
  return new TextDecoder().decode(plainBuf);
}

export async function verifySignatureWithPublicKey(
  publicKeyPem: string,
  message: string,
  signatureB64: string
): Promise<boolean> {
  const pub = await importPublicKeyForVerify(publicKeyPem);
  const data = new TextEncoder().encode(message);
  const sig = b64ToUint8Array(signatureB64);
  try {
    return await crypto.subtle.verify(
      { name: "RSA-PSS", saltLength: 32 },
      pub,
      new Uint8Array(sig).buffer, 
      data
    );
  } catch (e) {
    console.warn("verifySignature error:", e);
    return false;
  }
}


export async function decryptMessagesBatch(
  raw: any[],
  privateKeyPem: string,
  members: Array<{ id: number; public_key?: string; username?: string }>
) {
  const idToPub: Record<number, string> = {};
  for (const m of members) {
    if (m.id != null && m.public_key) idToPub[m.id] = m.public_key;
  }

  const out = [];
  for (const item of raw) {
    const fromId = item.from_user_id ?? item.sender_id ?? null;
    const encrypted = item.encrypted_message ?? item.cipher ?? null;
    const signature = item.signature ?? null;
    const senderPem = item.sender_public_key ?? (fromId != null ? idToPub[fromId] : undefined);

    let content = "";
    let verified = false;
    try {
      if (!encrypted) {
        content = item.content ?? "";
      } else {
        content = await decryptWithPrivateKey(privateKeyPem, encrypted);
      }

      if (signature && senderPem) {
        verified = await verifySignatureWithPublicKey(senderPem, content, signature);
      }
    } catch (e) {
      console.warn("decryptMessagesBatch: failed to decrypt/verify", e);
      content = "[Невозможно расшифровать сообщение]";
      verified = false;
    }

    out.push({
      from_user_id: fromId,
      content,
      timestamp: item.timestamp ?? item.created_at ?? item.time ?? null,
      verified,
      raw: item,
    });
  }

  return out;
}

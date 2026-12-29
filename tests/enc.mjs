// Mã hoá dữ liệu giả theo đúng sơ đồ index.html: PBKDF2-SHA256(iter) -> AES-GCM 256, các trường base64
import { webcrypto as C } from "node:crypto";
export async function encrypt(obj, pin, iter = 1000) {
  const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12));
  const base = await C.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]);
  const key = await C.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const ct = new Uint8Array(await C.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
  const b = u => Buffer.from(u).toString("base64");
  return { v: 1, iter, salt: b(salt), iv: b(iv), ct: b(ct) };
}

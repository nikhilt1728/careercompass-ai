import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { env } from "../config/env.js";

const key = createHash("sha256").update(env.INTEGRATION_ENCRYPTION_KEY).digest();

export function encryptProviderToken(token) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return {
    encryptedAccessToken: encrypted.toString("base64url"),
    tokenIv: iv.toString("base64url"),
    tokenTag: cipher.getAuthTag().toString("base64url"),
  };
}

export function decryptProviderToken(account) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(account.tokenIv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(account.tokenTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(account.encryptedAccessToken, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

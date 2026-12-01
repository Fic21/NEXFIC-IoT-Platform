
import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const KEY_VERSION = 1;

export type EncryptedSecret = {
  ciphertext: string;
  nonce: string;
  authenticationTag: string;
  keyVersion: number;
};

function getEncryptionKey(): Buffer {
  const keyHex = process.env.DEVICE_SECRET_ENCRYPTION_KEY;

  if (!keyHex || !/^[a-fA-F0-9]{64}$/.test(keyHex)) {
    throw new Error(
      "DEVICE_SECRET_ENCRYPTION_KEY ausente ou inválida. Esperado: 64 caracteres hexadecimais."
    );
  }

  return Buffer.from(keyHex, "hex");
}

export function encryptConnectionSecret(
  plaintext: string
): EncryptedSecret {
  if (typeof plaintext !== "string" || plaintext.length === 0) {
    throw new Error("O segredo não pode estar vazio.");
  }

  const key = getEncryptionKey();
  const nonce = randomBytes(12);

  const cipher = createCipheriv(ALGORITHM, key, nonce);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);

  return {
    ciphertext: encrypted.toString("base64"),
    nonce: nonce.toString("base64"),
    authenticationTag: cipher.getAuthTag().toString("base64"),
    keyVersion: KEY_VERSION,
  };
}

export function decryptConnectionSecret(
  secret: EncryptedSecret
): string {
  if (secret.keyVersion !== KEY_VERSION) {
    throw new Error(
      `Versão de chave não suportada: ${secret.keyVersion}.`
    );
  }

  const key = getEncryptionKey();

  const nonce = Buffer.from(secret.nonce, "base64");
  const ciphertext = Buffer.from(secret.ciphertext, "base64");
  const authenticationTag = Buffer.from(
    secret.authenticationTag,
    "base64"
  );

  if (nonce.length !== 12 || authenticationTag.length !== 16) {
    throw new Error("Dados criptográficos inválidos.");
  }

  const decipher = createDecipheriv(ALGORITHM, key, nonce);
  decipher.setAuthTag(authenticationTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

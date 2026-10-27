import { decryptBase64, decryptWithAes, encryptBase64, encryptWithAes, generateAesKey } from '@/utils/crypto';
import { decrypt, encrypt } from '@/utils/jsencrypt';

export const encryptHeader = 'encrypt-key';

export function encryptRequestData(data: unknown) {
  const aesKey = generateAesKey();
  return {
    encryptKey: encrypt(encryptBase64(aesKey)),
    encryptedData: encryptWithAes(typeof data === 'string' ? data : JSON.stringify(data ?? {}), aesKey)
  };
}

export function decryptResponseData(data: unknown, encryptKey?: string) {
  if (!encryptKey || typeof data !== 'string') {
    return data;
  }
  const base64Str = decrypt(encryptKey);
  const aesKey = decryptBase64(base64Str.toString());
  const decryptData = decryptWithAes(data, aesKey);
  return JSON.parse(decryptData);
}

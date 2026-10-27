import { ecb } from '@noble/ciphers/aes.js';

function encodeUtf8(value: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value);
  }
  const encoded = encodeURIComponent(value);
  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i += 1) {
    if (encoded[i] === '%') {
      bytes.push(Number.parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(encoded.charCodeAt(i));
    }
  }
  return new Uint8Array(bytes);
}

function decodeUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }
  return decodeURIComponent(Array.from(bytes, byte => `%${byte.toString(16).padStart(2, '0')}`).join(''));
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

export function generateAesKey(): Uint8Array {
  const alphabet = '0123456789abcdef';
  const random = new Uint8Array(32);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(random);
  } else {
    for (let i = 0; i < random.length; i += 1) {
      random[i] = Math.floor(Math.random() * 256);
    }
  }
  return encodeUtf8(Array.from(random, byte => alphabet[byte & 15]).join(''));
}

export const encryptBase64 = (bytes: Uint8Array): string => uni.arrayBufferToBase64(asArrayBuffer(bytes));
export const decryptBase64 = (value: string): Uint8Array => new Uint8Array(uni.base64ToArrayBuffer(value));

export const encryptWithAes = (message: string, aesKey: Uint8Array): string =>
  encryptBase64(ecb(aesKey).encrypt(encodeUtf8(message)));

export const decryptWithAes = (message: string, aesKey: Uint8Array): string =>
  decodeUtf8(ecb(aesKey).decrypt(decryptBase64(message)));

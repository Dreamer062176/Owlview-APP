import JSEncrypt from 'jsencrypt';

const publicKey = import.meta.env.VITE_APP_RSA_PUBLIC_KEY;
const privateKey = import.meta.env.VITE_APP_RSA_PRIVATE_KEY;

export function encrypt(txt: string) {
  const encryptor = new JSEncrypt();
  encryptor.setPublicKey(publicKey);
  return encryptor.encrypt(txt) || '';
}

export function decrypt(txt: string) {
  const decryptor = new JSEncrypt();
  decryptor.setPrivateKey(privateKey);
  return decryptor.decrypt(txt) || '';
}

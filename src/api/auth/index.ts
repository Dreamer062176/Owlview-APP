import { http } from '@/http/http';
import type { LoginData, LoginResult, UserInfoResult, VerifyCodeResult } from './types';

const clientId = import.meta.env.VITE_APP_CLIENT_ID;

export function login(data: LoginData) {
  return http.post<LoginResult>(
    '/auth/login',
    {
      ...data,
      clientId: data.clientId || clientId,
      grantType: data.grantType || 'password'
    },
    undefined,
    { isToken: false, isEncrypt: true, repeatSubmit: false }
  );
}

export function logout() {
  return http.post<void>('/auth/logout');
}

export function getCodeImg() {
  return http.get<VerifyCodeResult>('/auth/code', undefined, { isToken: false });
}

export function getInfo() {
  return http.get<UserInfoResult>('/system/user/getInfo');
}

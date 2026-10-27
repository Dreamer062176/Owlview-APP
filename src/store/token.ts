import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { LoginData } from '@/api/auth/types';
import { login as loginApi, logout as logoutApi } from '@/api/auth';
import { removeToken, setToken } from '@/utils/auth';
import { useUserStore } from './user';

export const useTokenStore = defineStore(
  'token',
  () => {
    const token = ref('');
    const hasLogin = computed(() => Boolean(token.value));
    const validToken = computed(() => token.value);

    const setLoginToken = (value: string) => {
      token.value = value;
      setToken(value);
    };

    const login = async (form: LoginData) => {
      const data = await loginApi(form);
      if (!data?.access_token) {
        throw new Error('登录响应缺少 access_token');
      }
      setLoginToken(data.access_token);
      await useUserStore().fetchUserInfo();
      return data;
    };

    const clearLogin = () => {
      token.value = '';
      removeToken();
      useUserStore().clearUserInfo();
    };

    const logout = async () => {
      try {
        await logoutApi();
      } finally {
        clearLogin();
      }
    };

    const updateNowTime = () => useTokenStore();
    const tryGetValidToken = async () => token.value;
    const refreshToken = async () => token.value;

    return {
      token,
      validToken,
      hasLogin,
      login,
      logout,
      clearLogin,
      setLoginToken,
      updateNowTime,
      tryGetValidToken,
      refreshToken
    };
  },
  { persist: true }
);

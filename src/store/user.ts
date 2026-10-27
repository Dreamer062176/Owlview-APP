import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { UserInfoResult, UserProfile } from '@/api/auth/types';
import { getInfo } from '@/api/auth';

const defaultUser: UserProfile = {
  userId: '',
  userName: '',
  nickName: '',
  avatar: '/static/images/default-avatar.png',
  avatarUrl: '/static/images/default-avatar.png'
};

function resolveAvatar(user?: UserProfile): string {
  if (user?.avatarUrl) {
    return user.avatarUrl;
  }
  if (typeof user?.avatar === 'string' && /^https?:\/\//.test(user.avatar)) {
    return user.avatar;
  }
  if (typeof user?.avatar === 'string' && user.avatar.startsWith('/')) {
    return user.avatar;
  }
  return String(defaultUser.avatar);
}

export const useUserStore = defineStore(
  'user',
  () => {
    const userInfo = ref<UserProfile>({ ...defaultUser });
    const roles = ref<string[]>([]);
    const permissions = ref<string[]>([]);

    const setUserInfo = (data: UserInfoResult) => {
      userInfo.value = {
        ...defaultUser,
        ...data.user,
        avatarUrl: resolveAvatar(data.user)
      };
      roles.value = data.roles?.length ? data.roles : ['ROLE_DEFAULT'];
      permissions.value = data.permissions || [];
    };

    const fetchUserInfo = async () => {
      const data = await getInfo();
      setUserInfo(data);
      return data;
    };

    const setUserAvatar = (avatarUrl: string) => {
      userInfo.value.avatarUrl = avatarUrl || defaultUser.avatarUrl;
    };

    const clearUserInfo = () => {
      userInfo.value = { ...defaultUser };
      roles.value = [];
      permissions.value = [];
    };

    return { userInfo, roles, permissions, fetchUserInfo, setUserInfo, setUserAvatar, clearUserInfo };
  },
  { persist: true }
);

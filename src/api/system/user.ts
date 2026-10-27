import type { UserProfile } from '@/api/auth/types';
import { http } from '@/http/http';

export interface UserProfileResult {
  user: UserProfile;
  roleGroup?: string;
  postGroup?: string;
}

export interface UserProfileForm {
  nickName?: string;
  phonenumber?: string;
  phoneNumber?: string;
  email?: string;
  sex?: string;
  gender?: string;
  avatar?: string | number;
}

export const getUserProfile = () => http.get<UserProfileResult>('/system/user/profile');
export const updateUserProfile = (data: UserProfileForm) => http.put<void>('/system/user/profile', data);
export const updateUserPwd = (oldPassword: string, newPassword: string) =>
  http.put<void>('/system/user/profile/updatePwd', { oldPassword, newPassword }, undefined, {
    isEncrypt: true,
    repeatSubmit: false
  });

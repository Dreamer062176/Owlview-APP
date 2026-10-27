export interface LoginData {
  username: string;
  password: string;
  code?: string;
  uuid?: string;
  clientId?: string;
  grantType?: string;
}

export interface LoginResult {
  access_token: string;
  expire_in?: number;
  client_id?: string;
  scope?: string;
  token_type?: string;
}

export interface VerifyCodeResult {
  captchaEnabled: boolean;
  uuid?: string;
  img?: string;
}

export interface UserProfile {
  userId: string | number;
  userName: string;
  nickName: string;
  avatar?: string | number;
  avatarUrl?: string;
  phonenumber?: string;
  phoneNumber?: string;
  email?: string;
  sex?: string;
  gender?: string;
  deptName?: string;
  dept?: { deptName?: string };
  [key: string]: any;
}

export interface UserInfoResult {
  user: UserProfile;
  roles: string[];
  permissions: string[];
}

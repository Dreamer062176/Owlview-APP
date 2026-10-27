export const TokenKey = 'Admin-Token';
export const getToken = () => uni.getStorageSync(TokenKey) as string;
export const setToken = (token: string) => uni.setStorageSync(TokenKey, token);
export const removeToken = () => uni.removeStorageSync(TokenKey);

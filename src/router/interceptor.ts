import { useTokenStore } from '@/store';
import { tabbarStore } from '@/tabbar/store';
import { getLastPage, parseUrlToObj } from '@/utils/index';

export const FG_LOG_ENABLE = false;
const whiteList = ['/pages/login/login'];

function normalizePath(path: string) {
  return path.startsWith('/') ? path : `/${path}`;
}

export const navigateToInterceptor = {
  invoke({ url, query }: { url: string; query?: Record<string, string> }) {
    if (url === undefined) {
      return;
    }
    let { path, query: _query } = parseUrlToObj(url);
    const myQuery = { ..._query, ...query };

    if (!path.startsWith('/')) {
      const currentPath = getLastPage()?.route || '';
      const normalizedCurrentPath = normalizePath(currentPath);
      const baseDir = normalizedCurrentPath.substring(0, normalizedCurrentPath.lastIndexOf('/'));
      path = `${baseDir}/${path}`;
    }

    path = normalizePath(path);
    const tokenStore = useTokenStore();
    if (!tokenStore.hasLogin && !whiteList.includes(path)) {
      const redirect = encodeURIComponent(
        `${path}${
          Object.keys(myQuery).length
            ? `?${Object.entries(myQuery)
                .map(([key, value]) => `${key}=${value}`)
                .join('&')}`
            : ''
        }`
      );
      uni.reLaunch({ url: `/pages/login/login?redirect=${redirect}` });
      return false;
    }

    tabbarStore.setAutoCurIdx(path);
  }
};

export const routeInterceptor = {
  install() {
    uni.addInterceptor('navigateTo', navigateToInterceptor);
    uni.addInterceptor('reLaunch', navigateToInterceptor);
    uni.addInterceptor('redirectTo', navigateToInterceptor);
    uni.addInterceptor('switchTab', navigateToInterceptor);
  }
};

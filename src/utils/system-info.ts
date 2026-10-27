interface WindowMetrics {
  windowWidth: number;
  windowHeight: number;
  statusBarHeight?: number;
  safeArea?: {
    bottom?: number;
  };
}

function getUniApi() {
  return uni as unknown as {
    getWindowInfo?: () => WindowMetrics;
    getAppBaseInfo?: () => { statusBarHeight?: number };
    getSystemInfoSync?: () => WindowMetrics;
  };
}

export function getWindowMetrics(): WindowMetrics {
  const uniApi = getUniApi();
  if (uniApi.getWindowInfo) {
    return uniApi.getWindowInfo();
  }
  return uniApi.getSystemInfoSync?.() || { windowWidth: 375, windowHeight: 667 };
}

export function getStatusBarHeight() {
  const windowInfo = getWindowMetrics();
  if (typeof windowInfo.statusBarHeight === 'number') {
    return windowInfo.statusBarHeight;
  }
  const appBaseInfo = getUniApi().getAppBaseInfo?.();
  return appBaseInfo?.statusBarHeight || 0;
}

export function rpxToPx(value: number) {
  return (value * getWindowMetrics().windowWidth) / 750;
}

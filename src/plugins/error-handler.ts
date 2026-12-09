import type { App } from 'vue';
import { isHandledHttpError } from '@/http/http';
import {
  formatErrorDebugDetail,
  installErrorDebugConsole,
  isErrorDebugEnabled,
  logErrorDebug,
  logErrorDebugBanner,
  showAppDebugModal
} from '@/utils/error-debug';
import { toast } from '@/utils/ui';

const IGNORED_PATTERNS = [/ResizeObserver loop/i, /Script error\.?/i];
const RECENT_TTL_MS = 3000;
const recentMap = new Map<string, number>();

function extractMessage(error: unknown): string {
  if (!error) return '应用发生未知异常';
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message || error.name || '页面运行异常';
  if (typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    if (typeof obj.msg === 'string' && obj.msg) return obj.msg;
    if (typeof obj.message === 'string' && obj.message) return obj.message;
    if (typeof obj.errMsg === 'string' && obj.errMsg) return obj.errMsg;
  }
  return '应用发生未知异常';
}

function shouldIgnore(msg: string): boolean {
  return IGNORED_PATTERNS.some((p) => p.test(msg));
}

function toastOnce(msg: string) {
  const now = Date.now();
  const prev = recentMap.get(msg) ?? 0;
  if (now - prev < RECENT_TTL_MS) return;
  recentMap.set(msg, now);
  if (recentMap.size > 40) {
    for (const [k, ts] of recentMap.entries()) {
      if (now - ts >= RECENT_TTL_MS) recentMap.delete(k);
    }
  }
  toast(msg);
}

function handleAppError(source: string, error: unknown, extra?: Record<string, unknown>) {
  if (isHandledHttpError(error)) {
    return;
  }

  const rawMsg = extractMessage(error);
  if (shouldIgnore(rawMsg)) {
    return;
  }

  if (isErrorDebugEnabled()) {
    logErrorDebug(source, error, { source, detail: extra });
    showAppDebugModal(`[${source}] 调试异常`, formatErrorDebugDetail(rawMsg, { source, detail: extra }));
    return;
  }

  console.error(`[AppErrorInterceptor][${source}]`, error, extra ?? '');
  toastOnce('页面操作异常，请稍后重试');
}

/**
 * 安装 APP / H5 全局报错拦截器（Vue 组件错误 / uni 全局错误 / H5 未捕获异常与 Promise）
 */
export function installAppErrorInterceptor(app: App) {
  installErrorDebugConsole();
  logErrorDebugBanner('App');

  // 1. Vue 组件与生命周期异常
  app.config.errorHandler = (err, instance, info) => {
    const compName = (instance?.$options as { name?: string; __name?: string } | undefined)?.name
      || (instance?.$options as { __name?: string } | undefined)?.__name
      || 'AnonymousPage';
    handleAppError('Vue', err, { component: compName, info });
  };

  // 2. uni-app 运行时与未捕获 Promise 监听（App / 小程序 / H5 兼容）
  if (typeof uni !== 'undefined') {
    if (typeof uni.onError === 'function') {
      uni.onError((err) => handleAppError('UniError', err));
    }
    if (typeof uni.onUnhandledRejection === 'function') {
      uni.onUnhandledRejection((res) => handleAppError('UniPromise', res?.reason));
    }
  }

  // 3. H5 浏览器环境兜底监听
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
      if (isHandledHttpError(event.reason)) {
        event.preventDefault();
        return;
      }
      event.preventDefault();
      handleAppError('Promise', event.reason);
    });

    window.addEventListener('error', (event: ErrorEvent) => {
      const err = event.error || event.message;
      if (!err) return;
      handleAppError('Runtime', err, { filename: event.filename, lineno: event.lineno });
    });
  }
}

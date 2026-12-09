/**
 * 错误调试开关（调试态错误拦截）
 *
 * 由环境变量 VITE_APP_ERROR_DEBUG 控制：
 * - true  : 调试模式，异常弹窗展示来源 / 请求地址 / 状态码 / 业务码 / 原始信息，便于联调与自测
 * - false : 生产模式，仅展示统一友好提示，详细信息只写控制台
 * - 未配置: 跟随开发模式（dev 打开，build 关闭）
 */
const STORAGE_KEY = 'owlview:error-debug';

function normalizeFlag(value: unknown): boolean | undefined {
  const flag = String(value ?? '')
    .replace(/^['"]|['"]$/g, '')
    .trim()
    .toLowerCase();
  if (flag === 'true' || flag === '1' || flag === 'on') return true;
  if (flag === 'false' || flag === '0' || flag === 'off') return false;
  return undefined;
}

/** 读取 URL 查询参数（仅 H5 生效）；兼容 history 与 hash 两种路由写法 */
function readUrlFlag(name: string): boolean | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const pick = (search: string) =>
      new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get(name);
    const fromSearch = pick(window.location.search);
    if (fromSearch !== null) return normalizeFlag(fromSearch);
    const hash = window.location.hash;
    const hashQueryIndex = hash.indexOf('?');
    if (hashQueryIndex >= 0) return normalizeFlag(pick(hash.slice(hashQueryIndex + 1)));
  } catch {
    /* 非法 URL 忽略 */
  }
  return undefined;
}

function readStoredFlag(): boolean | undefined {
  try {
    if (typeof localStorage !== 'undefined') {
      const value = normalizeFlag(localStorage.getItem(STORAGE_KEY));
      if (value !== undefined) return value;
    }
    if (typeof uni !== 'undefined') {
      const value = normalizeFlag(uni.getStorageSync(STORAGE_KEY));
      if (value !== undefined) return value;
    }
  } catch {
    /* 忽略存储异常 */
  }
  return undefined;
}

function writeStoredFlag(value: '1' | '0') {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* 忽略存储异常 */
  }
  try {
    if (typeof uni !== 'undefined') uni.setStorageSync(STORAGE_KEY, value);
  } catch {
    /* 忽略存储异常 */
  }
}

let runtimeOverride: boolean | undefined;
let runtimeOverrideLoaded = false;

/** 运行时覆盖：已部署的生产包无需重新构建即可临时开启调试 */
function loadRuntimeOverride(): boolean | undefined {
  if (runtimeOverrideLoaded) return runtimeOverride;
  runtimeOverrideLoaded = true;

  const fromUrl = readUrlFlag('errorDebug');
  if (fromUrl !== undefined) {
    writeStoredFlag(fromUrl ? '1' : '0');
    runtimeOverride = fromUrl;
    return runtimeOverride;
  }

  runtimeOverride = readStoredFlag();
  return runtimeOverride;
}

/**
 * 是否开启调试态错误拦截，优先级：
 * 1. URL ?errorDebug=1/0（仅 H5；会写入本地存储）
 * 2. 本地存储 'owlview:error-debug'（H5 控制台 owlviewErrorDebug.on()/off()，App 端 uni.setStorageSync）
 * 3. 环境变量 VITE_APP_ERROR_DEBUG
 * 4. 开发模式兜底
 */
export function isErrorDebugEnabled(): boolean {
  const runtime = loadRuntimeOverride();
  if (runtime !== undefined) return runtime;
  const envFlag = normalizeFlag(import.meta.env.VITE_APP_ERROR_DEBUG);
  if (envFlag !== undefined) return envFlag;
  return import.meta.env.DEV || import.meta.env.MODE === 'development';
}

export interface ErrorDebugMeta {
  /** 异常来源：Vue / UniError / UniPromise / Promise / Runtime / Http */
  source?: string;
  /** 请求方法 */
  method?: string;
  /** 请求地址 */
  url?: string;
  /** HTTP 状态码 */
  status?: number | string;
  /** 业务状态码 */
  code?: number | string;
  /** 当前页面路由 */
  path?: string;
  /** 附加原始信息（响应体、参数、组件名等） */
  detail?: unknown;
}

const MAX_DETAIL_LENGTH = 600;
const MAX_MODAL_LENGTH = 900;
const DEBUG_MODAL_TTL_MS = 3000;
const recentDebugKeys = new Map<string, number>();

function safeStringify(value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  try {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    return text.length > MAX_DETAIL_LENGTH ? `${text.slice(0, MAX_DETAIL_LENGTH)}...` : text;
  } catch {
    return String(value);
  }
}

/** 组装调试弹窗文本，每行一个关键字段（showModal 支持换行） */
export function formatErrorDebugDetail(message: string, meta: ErrorDebugMeta = {}): string {
  const lines = [message];
  if (meta.source) lines.push(`来源: ${meta.source}`);
  const request = [meta.method, meta.url].filter(Boolean).join(' ');
  if (request) lines.push(`请求: ${request}`);
  if (meta.status !== undefined && meta.status !== '') lines.push(`HTTP 状态: ${meta.status}`);
  if (meta.code !== undefined && meta.code !== '') lines.push(`业务码: ${meta.code}`);
  if (meta.path) lines.push(`页面: ${meta.path}`);
  const detailText = safeStringify(meta.detail);
  if (detailText) lines.push(`详情: ${detailText}`);
  return lines.join('\n');
}

function shouldShowDebugModal(key: string): boolean {
  const now = Date.now();
  const lastAt = recentDebugKeys.get(key) ?? 0;
  if (now - lastAt < DEBUG_MODAL_TTL_MS) return false;
  recentDebugKeys.set(key, now);
  if (recentDebugKeys.size > 30) {
    for (const [item, ts] of recentDebugKeys.entries()) {
      if (now - ts >= DEBUG_MODAL_TTL_MS) recentDebugKeys.delete(item);
    }
  }
  return true;
}

/** 调试模式：用 showModal 展示可读详情（toast 无法展示多行），同一错误 3 秒内去重 */
export function showAppDebugModal(title: string, content: string) {
  if (!isErrorDebugEnabled()) return;
  if (!shouldShowDebugModal(`${title}:${content}`)) return;
  uni.showModal({
    title,
    content: content.length > MAX_MODAL_LENGTH ? `${content.slice(0, MAX_MODAL_LENGTH)}...` : content,
    showCancel: false,
    confirmText: '知道了',
    confirmColor: '#1769e0'
  });
}

/** 调试模式下输出完整异常对象到控制台 */
export function logErrorDebug(source: string, error: unknown, meta?: ErrorDebugMeta) {
  if (!isErrorDebugEnabled()) return;
  console.error(`[ErrorDebug][${source}]`, error, meta ?? '');
}

/** 安装时打印一次开关状态，便于确认当前环境口径 */
export function logErrorDebugBanner(scene: string) {
  if (!isErrorDebugEnabled()) return;
  const source = loadRuntimeOverride() !== undefined ? '运行时开关' : 'VITE_APP_ERROR_DEBUG';
  console.info(`[ErrorDebug] ${scene} 调试错误拦截已开启（来源：${source}）`);
}

interface ErrorDebugConsoleApi {
  on(): void;
  off(): void;
  reset(): void;
  status(): boolean;
}

type ErrorDebugWindow = Window & { owlviewErrorDebug?: ErrorDebugConsoleApi };

/**
 * 控制台入口：H5 可执行 owlviewErrorDebug.on() / off() / reset() / status()
 * App / 小程序：在调试控制台执行 uni.setStorageSync('owlview:error-debug', '1') 后重启应用
 */
export function installErrorDebugConsole() {
  if (typeof window === 'undefined') return;
  const api: ErrorDebugConsoleApi = {
    on() {
      writeStoredFlag('1');
      runtimeOverride = true;
      runtimeOverrideLoaded = true;
      console.info('[ErrorDebug] 调试错误拦截已开启，刷新页面后生效；关闭请执行 owlviewErrorDebug.off()');
    },
    off() {
      writeStoredFlag('0');
      runtimeOverride = false;
      runtimeOverrideLoaded = true;
      console.info('[ErrorDebug] 调试错误拦截已关闭，刷新页面后生效');
    },
    reset() {
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* 忽略存储异常 */
      }
      try {
        if (typeof uni !== 'undefined') uni.removeStorageSync(STORAGE_KEY);
      } catch {
        /* 忽略存储异常 */
      }
      runtimeOverride = undefined;
      runtimeOverrideLoaded = false;
      console.info('[ErrorDebug] 已恢复默认开关（跟随环境变量）');
    },
    status: () => isErrorDebugEnabled()
  };
  (window as ErrorDebugWindow).owlviewErrorDebug = api;
}

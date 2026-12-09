import type { CustomRequestOptions, RuoYiResult } from '@/http/types';
import { isErrorDebugEnabled, logErrorDebug, showAppDebugModal, formatErrorDebugDetail } from '@/utils/error-debug';
import { removeToken } from '@/utils/auth';
import { decryptResponseData, encryptHeader } from '@/utils/request-encrypt';
import { toLoginPage } from '@/utils/toLoginPage';
import { toast } from '@/utils/ui';

const HTTP_STATUS_MESSAGE: Record<number, string> = {
  403: '暂无访问权限',
  404: '请求的接口不存在',
  408: '请求超时，请稍后重试',
  500: '服务器异常，请稍后重试',
  502: '服务网关异常，请稍后重试',
  503: '服务暂时不可用，请稍后重试'
};

let lastToastMsg = '';
let lastToastAt = 0;

function toastErrorDeduped(msg: string) {
  const now = Date.now();
  if (msg === lastToastMsg && now - lastToastAt < 2000) return;
  lastToastMsg = msg;
  lastToastAt = now;
  toast(msg);
}

function markHandledError<T>(err: T): T {
  if (err && typeof err === 'object') {
    (err as Record<string, unknown>).isHandled = true;
  }
  return err;
}

export function isHandledHttpError(error: unknown): boolean {
  return Boolean((error as { isHandled?: boolean } | undefined)?.isHandled);
}

export function http<T>(options: CustomRequestOptions) {
  return new Promise<T>((resolve, reject) => {
    uni.request({
      ...options,
      dataType: 'json',
      // #ifndef MP-WEIXIN
      responseType: 'json',
      // #endif
      success(res) {
        const responseHeader = res.header || {};
        const responseData = decryptResponseData(
          res.data,
          responseHeader[encryptHeader] || responseHeader[encryptHeader.toLowerCase()] || responseHeader['Encrypt-Key']
        ) as RuoYiResult<T>;

        const code = responseData?.code ?? res.statusCode;
        const msg = responseData?.msg || responseData?.message || HTTP_STATUS_MESSAGE[res.statusCode] || '请求失败，请稍后重试';

        if (res.statusCode === 401 || code === 401) {
          logErrorDebug('Http401', responseData, {
            source: 'Http',
            method: options.method || 'GET',
            url: options.url,
            status: res.statusCode
          });
          removeToken();
          toLoginPage({ mode: 'reLaunch' });
          return reject(markHandledError(responseData || new Error('登录已过期')));
        }

        if (res.statusCode >= 200 && res.statusCode < 300 && code === 200) {
          return resolve(responseData.data as T);
        }

        if (isErrorDebugEnabled()) {
          showAppDebugModal(
            '接口异常（调试模式）',
            formatErrorDebugDetail(msg, {
              source: 'Http',
              method: options.method || 'GET',
              url: options.url,
              status: res.statusCode,
              code,
              detail: { query: options.query, data: options.data, response: responseData }
            })
          );
          console.error('[ErrorDebug][Http]', { url: options.url, statusCode: res.statusCode, code, responseData });
        } else if (!options.hideErrorToast) {
          toastErrorDeduped(msg);
        }
        return reject(markHandledError(responseData || new Error(msg)));
      },
      fail(err) {
        const errMsg = String((err as { errMsg?: string } | undefined)?.errMsg || '');
        const friendly = errMsg.includes('timeout') ? '网络请求超时，请稍后重试' : '网络连接异常，请稍后重试';
        if (isErrorDebugEnabled()) {
          showAppDebugModal(
            '网络异常（调试模式）',
            formatErrorDebugDetail(friendly, {
              source: 'Http',
              method: options.method || 'GET',
              url: options.url,
              detail: { errMsg, query: options.query, data: options.data }
            })
          );
          console.error('[ErrorDebug][Http][fail]', err, options);
        } else if (!options.hideErrorToast) {
          toastErrorDeduped(friendly);
        }
        reject(markHandledError(err));
      }
    });
  });
}

export function httpGet<T>(
  url: string,
  query?: Record<string, any>,
  header?: Record<string, any>,
  options?: Partial<CustomRequestOptions>
) {
  return http<T>({ url, query, method: 'GET', header, ...options });
}

export function httpPost<T>(
  url: string,
  data?: Record<string, any>,
  query?: Record<string, any>,
  header?: Record<string, any>,
  options?: Partial<CustomRequestOptions>
) {
  return http<T>({ url, query, data, method: 'POST', header, ...options });
}

export function httpPut<T>(
  url: string,
  data?: Record<string, any>,
  query?: Record<string, any>,
  header?: Record<string, any>,
  options?: Partial<CustomRequestOptions>
) {
  return http<T>({ url, data, query, method: 'PUT', header, ...options });
}

export function httpDelete<T>(
  url: string,
  query?: Record<string, any>,
  header?: Record<string, any>,
  options?: Partial<CustomRequestOptions>
) {
  return http<T>({ url, query, method: 'DELETE', header, ...options });
}

http.get = httpGet;
http.post = httpPost;
http.put = httpPut;
http.delete = httpDelete;
http.Get = httpGet;
http.Post = httpPost;
http.Put = httpPut;
http.Delete = httpDelete;

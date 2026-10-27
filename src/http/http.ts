import type { CustomRequestOptions, RuoYiResult } from '@/http/types';
import { removeToken } from '@/utils/auth';
import { decryptResponseData, encryptHeader } from '@/utils/request-encrypt';
import { toLoginPage } from '@/utils/toLoginPage';
import { toast } from '@/utils/ui';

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
        const msg = responseData?.msg || responseData?.message || '请求错误';

        if (res.statusCode === 401 || code === 401) {
          removeToken();
          toLoginPage({ mode: 'reLaunch' });
          return reject(responseData);
        }

        if (res.statusCode >= 200 && res.statusCode < 300 && code === 200) {
          return resolve(responseData.data as T);
        }

        if (!options.hideErrorToast) {
          toast(msg);
        }
        return reject(responseData);
      },
      fail(err) {
        if (!options.hideErrorToast) {
          toast('网络错误，请稍后重试');
        }
        reject(err);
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

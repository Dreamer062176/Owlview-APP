import type { CustomRequestOptions, RuoYiResult } from '@/http/types';
import { removeToken } from '@/utils/auth';
import { decryptResponseData, encryptHeader } from '@/utils/request-encrypt';
import { toLoginPage } from '@/utils/toLoginPage';
import { toast } from '@/utils/ui';

export function requestData<T>(options: CustomRequestOptions) {
  return new Promise<T>((resolve, reject) => {
    uni.request({
      ...options,
      dataType: 'json',
      // #ifndef MP-WEIXIN
      responseType: 'json',
      // #endif
      success(res) {
        const responseHeader = res.header || {};
        const body = decryptResponseData(
          res.data,
          responseHeader[encryptHeader] || responseHeader[encryptHeader.toLowerCase()] || responseHeader['Encrypt-Key']
        ) as RuoYiResult<T>;
        const code = body?.code ?? res.statusCode;
        const msg = body?.msg || body?.message || '请求失败';

        if (res.statusCode === 401 || code === 401) {
          removeToken();
          toLoginPage({ mode: 'reLaunch' });
          reject(body);
          return;
        }

        if (res.statusCode >= 200 && res.statusCode < 300 && code === 200) {
          resolve(body.data as T);
          return;
        }

        if (!options.hideErrorToast) {
          toast(msg);
        }
        reject(body);
      },
      fail(error) {
        if (!options.hideErrorToast) {
          toast('网络错误，请稍后重试');
        }
        reject(error);
      }
    });
  });
}

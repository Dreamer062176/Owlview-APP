import type { CustomRequestOptions } from '@/http/types';
import { getEnvBaseUrl } from '@/utils';
import { getToken } from '@/utils/auth';
import { encryptHeader, encryptRequestData } from '@/utils/request-encrypt';
import { stringifyQuery } from './tools/queryString';

const baseUrl = getEnvBaseUrl();

const httpInterceptor = {
  invoke(options: CustomRequestOptions) {
    if (options.query) {
      const queryStr = stringifyQuery(options.query);
      options.url += options.url.includes('?') ? `&${queryStr}` : `?${queryStr}`;
    }

    if (!options.url.startsWith('http') && !options.url.startsWith(`${baseUrl}/`)) {
      options.url = baseUrl + options.url;
    }

    options.timeout = 60000;
    options.header = {
      'Content-Type': 'application/json;charset=utf-8',
      clientid: import.meta.env.VITE_APP_CLIENT_ID,
      ...options.header
    };

    const isToken = options.header?.isToken === false;
    if (!isToken) {
      const token = getToken();
      if (token) {
        options.header.Authorization = `Bearer ${token}`;
      }
    }

    const isEncrypt = options.header?.isEncrypt === true || options.header?.isEncrypt === 'true';
    if (
      JSON.parse(import.meta.env.VITE_APP_ENCRYPT || 'false') &&
      isEncrypt &&
      (options.method === 'POST' || options.method === 'PUT')
    ) {
      const encrypted = encryptRequestData(options.data);
      options.header[encryptHeader] = encrypted.encryptKey;
      options.data = encrypted.encryptedData;
    }

    delete options.header.isToken;
    delete options.header.isEncrypt;
    delete options.header.repeatSubmit;
    return options;
  }
};

export const requestInterceptor = {
  install() {
    uni.addInterceptor('request', httpInterceptor);
    uni.addInterceptor('uploadFile', httpInterceptor);
  }
};

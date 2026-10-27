import { useTokenStore } from '@/store';
import { getEnvBaseUrl } from '@/utils';
import { toast } from '@/utils/ui';

export interface OssUploadVO {
  url: string;
  fileName: string;
  ossId: string;
}

export function uploadOss(filePath: string, formData: Record<string, any> = {}) {
  return new Promise<OssUploadVO>((resolve, reject) => {
    uni.uploadFile({
      url: `${getEnvBaseUrl()}/resource/oss/upload`,
      filePath,
      name: 'file',
      formData,
      header: {
        Authorization: `Bearer ${useTokenStore().token}`,
        clientid: import.meta.env.VITE_APP_CLIENT_ID
      },
      success(res) {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 200) {
            resolve(data.data);
          } else {
            toast(data.msg || '上传失败');
            reject(data);
          }
        } catch (error) {
          reject(error);
        }
      },
      fail: reject
    });
  });
}

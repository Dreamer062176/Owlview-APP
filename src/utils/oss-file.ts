import type { RuoYiResult } from '@/http/types';
import { toast } from '@/utils/ui';

export interface OssUploadVO {
  url: string;
  fileName: string;
  ossId: string;
  originalName?: string;
  fileSuffix?: string;
}

export interface OssFileVO {
  ossId: string | number;
  fileName?: string;
  originalName?: string;
  url?: string;
  fileSuffix?: string;
}

export interface PickedFile {
  path?: string;
  tempFilePath?: string;
  name?: string;
}

export function normalizeOssIds(ids?: string | number) {
  return String(ids || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

export function attachmentDisplayName(item: OssFileVO | OssUploadVO) {
  return item.originalName || item.fileName || '附件';
}

export function isImageFile(item: Pick<OssFileVO | OssUploadVO, 'url' | 'fileName' | 'originalName' | 'fileSuffix'>) {
  const target = `${item.url || ''} ${item.originalName || item.fileName || ''} ${item.fileSuffix || ''}`;
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(target);
}

export function pickFiles(count = 5) {
  return new Promise<PickedFile[]>((resolve, reject) => {
    const uniAny = uni as any;
    if (uniAny.chooseMessageFile) {
      uniAny.chooseMessageFile({
        count,
        type: 'all',
        success: (res: any) => resolve(res.tempFiles || []),
        fail: reject
      });
      return;
    }
    if (uniAny.chooseFile) {
      uniAny.chooseFile({
        count,
        success: (res: any) => resolve(res.tempFiles || []),
        fail: reject
      });
      return;
    }
    uni.chooseImage({
      count,
      success: res => {
        const tempFiles = Array.isArray(res.tempFiles) ? res.tempFiles : [];
        resolve(tempFiles.map((item: any) => ({ path: item.path, name: item.name })));
      },
      fail: reject
    });
  });
}

export function chooseImageFile() {
  return new Promise<string | undefined>((resolve, reject) => {
    // #ifdef MP-WEIXIN
    uni.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: res => resolve(res.tempFiles[0]?.tempFilePath),
      fail: reject
    });
    // #endif

    // #ifndef MP-WEIXIN
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: res => resolve(res.tempFilePaths[0]),
      fail: reject
    });
    // #endif
  });
}

export function chooseVideoFile(maxDuration = 15) {
  return new Promise<{ tempFilePath: string; duration: number } | null>((resolve, reject) => {
    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      maxDuration,
      success: (res) => {
        resolve({
          tempFilePath: res.tempFilePath,
          duration: Math.ceil(res.duration || 0)
        });
      },
      fail: reject
    });
  });
}

export function uploadOssFile(filePath: string, bizType = 'workflow') {
  return new Promise<OssUploadVO>((resolve, reject) => {
    uni.uploadFile({
      url: '/resource/oss/upload',
      filePath,
      name: 'file',
      formData: { ossExt: JSON.stringify({ bizType }) },
      success(res) {
        try {
          const body = JSON.parse(res.data) as RuoYiResult<OssUploadVO>;
          const code = body?.code ?? res.statusCode;
          const msg = body?.msg || body?.message || '上传失败';
          if (res.statusCode >= 200 && res.statusCode < 300 && code === 200 && body.data) {
            resolve(body.data);
            return;
          }
          toast(msg);
          reject(body);
        } catch (error) {
          toast('上传失败');
          reject(error);
        }
      },
      fail(error) {
        toast('上传失败');
        reject(error);
      }
    });
  });
}

export function copyAttachmentUrl(url?: string) {
  if (!url) {
    toast('附件地址为空');
    return;
  }
  uni.setClipboardData({
    data: url,
    success: () => toast('链接已复制')
  });
}

export function previewOssFile<T extends OssFileVO | OssUploadVO>(item: T, list: T[]) {
  const url = item.url;
  if (!url) {
    toast('附件地址为空');
    return;
  }
  if (isImageFile(item)) {
    const urls = list.filter(file => file.url && isImageFile(file)).map(file => file.url as string);
    uni.previewImage({ urls, current: url });
    return;
  }

  const uniAny = uni as any;
  if (uniAny.downloadFile && uniAny.openDocument) {
    uniAny.downloadFile({
      url,
      success: (res: any) => {
        if (res.statusCode >= 200 && res.statusCode < 300 && res.tempFilePath) {
          uniAny.openDocument({
            filePath: res.tempFilePath,
            showMenu: true,
            fail: () => copyAttachmentUrl(url)
          });
          return;
        }
        copyAttachmentUrl(url);
      },
      fail: () => copyAttachmentUrl(url)
    });
    return;
  }

  copyAttachmentUrl(url);
}

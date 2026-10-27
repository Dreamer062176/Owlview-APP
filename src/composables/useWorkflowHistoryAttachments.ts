import type { FlowTaskVO } from '@/api/workflow/task';
import { normalizeOssIds, type OssFileVO } from '@/utils/oss-file';
import { requestData } from '@/utils/request-data';

export function useWorkflowHistoryAttachments() {
  const historyAttachmentMap = ref<Record<string, OssFileVO[]>>({});

  function historyAttachmentKey(item: FlowTaskVO) {
    return normalizeOssIds(item.ext).join(',');
  }

  function historyAttachments(item: FlowTaskVO) {
    const key = historyAttachmentKey(item);
    return key ? historyAttachmentMap.value[key] || [] : [];
  }

  async function loadHistoryAttachments(items: FlowTaskVO[]) {
    const keys = Array.from(new Set(items.map(historyAttachmentKey).filter(Boolean)));
    await Promise.allSettled(
      keys.map(async key => {
        if (historyAttachmentMap.value[key]) {
          return;
        }
        const files = await requestData<OssFileVO[]>({ url: `/resource/oss/listByIds/${key}`, method: 'GET' });
        historyAttachmentMap.value[key] = files || [];
      })
    );
  }

  return {
    historyAttachmentMap,
    historyAttachmentKey,
    historyAttachments,
    loadHistoryAttachments
  };
}

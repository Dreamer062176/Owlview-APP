import type { PageResult } from '@/http/types';
import { useUserStore } from '@/store';
import { getToken } from '@/utils/auth';
import { countUnreadMessages, getMessageBox, syncMessageTabbarBadge } from '@/utils/message-center';
import { requestData } from '@/utils/request-data';
import { syncTaskTabbarBadge } from '@/utils/workflow-badge';

let syncing = false;
let lastSyncAt = 0;
const SYNC_INTERVAL = 10000;

interface TaskCountRow {
  id: string | number;
}

export function clearAppBadges() {
  syncTaskTabbarBadge(0);
  syncMessageTabbarBadge(0);
}

export async function syncAppBadges(options: { force?: boolean } = {}) {
  if (!getToken()) {
    clearAppBadges();
    return;
  }

  const now = Date.now();
  if (!options.force && (syncing || now - lastSyncAt < SYNC_INTERVAL)) {
    return;
  }

  syncing = true;
  try {
    const [taskRes, messageRes] = await Promise.allSettled([
      requestData<PageResult<TaskCountRow>>({
        url: '/workflow/task/pageByTaskWait',
        method: 'GET',
        query: { pageNum: 1, pageSize: 1 },
        hideErrorToast: true
      }),
      getMessageBox({ hideErrorToast: true })
    ]);

    if (taskRes.status === 'fulfilled') {
      syncTaskTabbarBadge(taskRes.value.total || 0);
    }
    if (messageRes.status === 'fulfilled') {
      const userId = useUserStore().userInfo.userId;
      syncMessageTabbarBadge(countUnreadMessages(userId, messageRes.value));
    }
    lastSyncAt = Date.now();
  } finally {
    syncing = false;
  }
}

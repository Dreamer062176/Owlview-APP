import { useUserStore } from '@/store';
import { setTabbarBadgeByPath } from '@/tabbar/store';
import { parseLocalDate } from '@/utils/date';
import { isMessageRead } from '@/utils/message-read';
import {
  resolvePushCategory,
  resolvePushContent,
  resolvePushTitle,
  type PushMessagePayload
} from '@/utils/push-message';
import { requestData } from '@/utils/request-data';
import { toast } from '@/utils/ui';
import { appendQuery, safeDecodeURIComponent } from '@/utils/url';

export type MessageTab = 'workflow' | 'system' | 'notice';

export interface MessageBoxVO {
  systemList?: MessageVO[];
  noticeList?: MessageVO[];
  workflowList?: MessageVO[];
}

export interface MessageVO {
  messageId: string | number;
  category?: string;
  type?: string;
  source?: string;
  title?: string;
  message?: string;
  content?: string;
  data?: any;
  path?: string;
  createTime?: string;
  [key: string]: any;
}

const LOCAL_MESSAGE_KEY = 'plus-app:local-push-messages';
const MAX_LOCAL_MESSAGES = 100;

function buildLocalMessageKey(userId: string | number) {
  return `${LOCAL_MESSAGE_KEY}:${userId}`;
}

function buildMessageKey(item: Pick<MessageVO, 'messageId' | 'type' | 'source' | 'message' | 'createTime'>) {
  if (item.messageId !== undefined && item.messageId !== null) {
    return String(item.messageId);
  }
  return [item.type, item.source, item.createTime, item.message].join(':');
}

function parseTimestamp(timestamp?: number) {
  if (!timestamp) {
    return Date.now();
  }
  return timestamp < 10000000000 ? timestamp * 1000 : timestamp;
}

function padNumber(value: number) {
  return String(value).padStart(2, '0');
}

function formatMessageTime(timestamp?: number) {
  const time = new Date(parseTimestamp(timestamp));
  return `${time.getFullYear()}-${padNumber(time.getMonth() + 1)}-${padNumber(time.getDate())} ${padNumber(time.getHours())}:${padNumber(time.getMinutes())}:${padNumber(time.getSeconds())}`;
}

function sortMessages(list: MessageVO[]) {
  const sorted: MessageVO[] = [];
  for (const item of list) {
    const itemTime = getMessageTime(item);
    const index = sorted.findIndex(current => itemTime > getMessageTime(current));
    if (index >= 0) {
      sorted.splice(index, 0, item);
    } else {
      sorted.push(item);
    }
  }
  return sorted;
}

function getMessageTime(item: MessageVO) {
  return parseLocalDate(item.createTime)?.getTime() || 0;
}

function normalizeList(list?: MessageVO[]) {
  return Array.isArray(list) ? list : [];
}

function readLocalMessages(userId: string | number) {
  if (!userId) {
    return [] as MessageVO[];
  }
  const messages = uni.getStorageSync(buildLocalMessageKey(userId));
  return Array.isArray(messages) ? (messages.filter(Boolean).slice(0, MAX_LOCAL_MESSAGES) as MessageVO[]) : [];
}

function writeLocalMessages(userId: string | number, messages: MessageVO[]) {
  if (!userId) {
    return;
  }
  uni.setStorageSync(buildLocalMessageKey(userId), sortMessages([...messages]).slice(0, MAX_LOCAL_MESSAGES));
}

function mergeMessageList(remoteList: MessageVO[], localList: MessageVO[]) {
  const map = new Map<string, MessageVO>();
  for (const item of localList) {
    map.set(buildMessageKey(item), item);
  }
  for (const item of remoteList) {
    const key = buildMessageKey(item);
    map.set(key, { ...map.get(key), ...item });
  }
  return sortMessages(Array.from(map.values()));
}

function categorizeLocalMessages(messages: MessageVO[]) {
  const box: MessageBoxVO = { systemList: [], noticeList: [], workflowList: [] };
  for (const item of messages) {
    if (item.category === 'notice') {
      box.noticeList?.push(item);
    } else if (item.category === 'workflow') {
      box.workflowList?.push(item);
    } else {
      box.systemList?.push(item);
    }
  }
  return box;
}

export function mergeLocalMessageBox(userId: string | number, box: MessageBoxVO) {
  const localBox = categorizeLocalMessages(readLocalMessages(userId));
  return {
    systemList: mergeMessageList(normalizeList(box.systemList), normalizeList(localBox.systemList)),
    noticeList: mergeMessageList(normalizeList(box.noticeList), normalizeList(localBox.noticeList)),
    workflowList: mergeMessageList(normalizeList(box.workflowList), normalizeList(localBox.workflowList))
  };
}

export function toMessageVO(payload: PushMessagePayload): MessageVO {
  const timestamp = parseTimestamp(payload.timestamp);
  return {
    messageId:
      payload.messageId ??
      `push:${payload.type || 'message'}:${payload.source || 'backend'}:${timestamp}:${payload.message || ''}`,
    category: resolvePushCategory(payload),
    type: payload.type,
    source: payload.source,
    title: resolvePushTitle(payload),
    message: payload.message || resolvePushContent(payload),
    content: resolvePushContent(payload),
    data: payload.data ?? null,
    path: payload.path,
    createTime: formatMessageTime(timestamp)
  };
}

export function appendPushMessage(userId: string | number, payload: PushMessagePayload, box?: MessageBoxVO) {
  const message = toMessageVO(payload);
  const localMessages = readLocalMessages(userId);
  const key = buildMessageKey(message);
  const nextLocal = [message, ...localMessages.filter(item => buildMessageKey(item) !== key)];
  writeLocalMessages(userId, nextLocal);
  return mergeLocalMessageBox(userId, box || {});
}

function getCurrentUserId(options?: { userId?: string | number }) {
  return options?.userId || useUserStore().userInfo.userId;
}

export async function getMessageBox(options?: { hideErrorToast?: boolean; userId?: string | number }) {
  const box = await requestData<MessageBoxVO>({
    url: '/resource/message/box',
    method: 'GET',
    hideErrorToast: options?.hideErrorToast
  });
  return mergeLocalMessageBox(getCurrentUserId(options), box || {});
}

export function getMessagesByTab(box: MessageBoxVO, tab: MessageTab) {
  const map: Record<MessageTab, MessageVO[]> = {
    workflow: box.workflowList || [],
    system: box.systemList || [],
    notice: box.noticeList || []
  };
  return map[tab];
}

export function flattenMessageBox(box: MessageBoxVO) {
  return [...(box.workflowList || []), ...(box.systemList || []), ...(box.noticeList || [])];
}

export function countUnreadMessages(userId: string | number, box: MessageBoxVO) {
  return flattenMessageBox(box).filter(item => !isMessageRead(userId, item.messageId)).length;
}

export function syncMessageTabbarBadge(unreadCount: number) {
  setTabbarBadgeByPath('/pages/message/index', unreadCount || undefined);
}

function parseMessagePath(path?: string) {
  const raw = safeDecodeURIComponent(String(path || '').trim());
  const hashIndex = raw.indexOf('#');
  let pathWithQuery = hashIndex >= 0 ? raw.slice(hashIndex + 1) : raw;
  if (!pathWithQuery.startsWith('/') && raw.includes('://')) {
    pathWithQuery = raw.replace(/^[a-z][a-z\d+\-.]*:\/\/[^/]+/i, '');
  }
  const queryIndex = pathWithQuery.indexOf('?');
  const pathname = queryIndex >= 0 ? pathWithQuery.slice(0, queryIndex) : pathWithQuery;
  const queryString = queryIndex >= 0 ? pathWithQuery.slice(queryIndex + 1) : '';
  const query: Record<string, string> = {};
  queryString
    .split('&')
    .filter(Boolean)
    .forEach(item => {
      const [key, ...valueParts] = item.split('=');
      if (!key) {
        return;
      }
      query[safeDecodeURIComponent(key)] = safeDecodeURIComponent(valueParts.join('=') || '');
    });
  return { raw, pathname, query };
}

function workflowDetailTarget(pathname: string, query: Record<string, string>) {
  const taskId = query.taskId || query.id;
  const businessId = query.businessId || query.businessKey || query.businessKeyId;
  const type = query.type || '';
  const formCustom = query.formCustom;
  const formPath = query.formPath;
  const readonly =
    type === 'view' ||
    pathname.includes('taskFinish') ||
    pathname.includes('taskCopyList') ||
    pathname.includes('myDocument');

  if (taskId) {
    const url = appendQuery('/pages/task/detail', {
      id: taskId,
      businessId,
      readonly: readonly ? '1' : '',
      formCustom,
      formPath
    });
    return { url, tab: '' };
  }

  if (businessId) {
    const url = appendQuery('/pages/apply/process-detail', {
      businessId,
      formCustom,
      formPath
    });
    return { url, tab: '' };
  }

  return undefined;
}

export function normalizeMessagePath(path?: string) {
  const { raw, pathname, query } = parseMessagePath(path);
  const source = pathname;
  if (!source) {
    return { url: '', tab: '' };
  }

  const detailTarget = workflowDetailTarget(source, query);
  if (detailTarget) {
    return detailTarget;
  }

  if (source === '/task/taskWaiting') {
    return { url: '/pages/task/index', tab: 'wait' };
  }
  if (source === '/task/taskFinish') {
    return { url: '/pages/task/index', tab: 'finish' };
  }
  if (source === '/task/taskCopyList') {
    return { url: '/pages/task/index', tab: 'copy' };
  }
  if (source === '/task/myDocument') {
    return { url: '/pages/apply/leave-list', tab: 'process' };
  }
  if (source.startsWith('/pages/')) {
    return { url: raw || source, tab: '' };
  }
  if (source.includes('task')) {
    return { url: '/pages/task/index', tab: 'wait' };
  }
  if (source.includes('document') || source.includes('apply')) {
    return { url: '/pages/apply/leave-list', tab: 'process' };
  }
  return { url: '', tab: '' };
}

export function navigateMessageTarget(path?: string) {
  const target = normalizeMessagePath(path);
  if (!target.url) {
    toast('暂无关联页面');
    return;
  }
  if (target.url === '/pages/task/index' && target.tab) {
    uni.setStorageSync('plus-app:task-tab', target.tab);
  }
  if (target.url === '/pages/apply/leave-list' && target.tab) {
    uni.setStorageSync('plus-app:leave-tab', target.tab);
  }
  uni.navigateTo({
    url: target.url,
    fail: () => uni.switchTab({ url: target.url })
  });
}

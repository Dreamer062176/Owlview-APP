const MESSAGE_READ_KEY = 'plus-app:message-read-ids';
const MAX_READ_IDS = 300;

function buildCacheKey(userId: string | number) {
  return `${MESSAGE_READ_KEY}:${userId}`;
}

function normalizeIds(ids: Array<string | number>) {
  const values = ids.map(item => String(item)).filter(Boolean);
  return Array.from(new Set(values)).slice(0, MAX_READ_IDS);
}

export function getMessageReadIds(userId: string | number) {
  if (!userId) {
    return [] as string[];
  }
  const ids = uni.getStorageSync(buildCacheKey(userId));
  return Array.isArray(ids) ? normalizeIds(ids) : [];
}

export function isMessageRead(userId: string | number, messageId?: string | number) {
  if (!userId || messageId === undefined || messageId === null) {
    return false;
  }
  return getMessageReadIds(userId).includes(String(messageId));
}

export function markMessageRead(userId: string | number, messageId?: string | number) {
  if (!userId || messageId === undefined || messageId === null) {
    return [] as string[];
  }
  return markMessageReadBatch(userId, [messageId]);
}

export function markMessageReadBatch(userId: string | number, messageIds: Array<string | number>) {
  if (!userId) {
    return [] as string[];
  }
  const current = getMessageReadIds(userId);
  const next = normalizeIds([...messageIds, ...current]);
  uni.setStorageSync(buildCacheKey(userId), next);
  return next;
}

export const PUSH_MESSAGE_TYPE = {
  MESSAGE: 'message',
  NOTICE: 'notice',
  LLM: 'llm',
  CUSTOM: 'custom'
} as const;

export const PUSH_MESSAGE_SOURCE = {
  BACKEND: 'backend',
  NOTICE: 'notice',
  WORKFLOW: 'workflow',
  LLM: 'llm',
  CLIENT: 'client'
} as const;

export interface PushMessagePayload {
  messageId?: string | number;
  category?: string;
  type?: string;
  source?: string;
  title?: string;
  message?: string;
  content?: string;
  data?: Record<string, any> | null;
  path?: string;
  timestamp?: number;
}

const messageCenterTypes = new Set<string>([PUSH_MESSAGE_TYPE.MESSAGE, PUSH_MESSAGE_TYPE.NOTICE]);

export function resolvePushCategory(payload: PushMessagePayload) {
  if (payload.category) {
    return payload.category;
  }
  if (payload.type === PUSH_MESSAGE_TYPE.NOTICE || payload.source === PUSH_MESSAGE_SOURCE.NOTICE) {
    return PUSH_MESSAGE_SOURCE.NOTICE;
  }
  if (payload.source === PUSH_MESSAGE_SOURCE.WORKFLOW) {
    return PUSH_MESSAGE_SOURCE.WORKFLOW;
  }
  return 'system';
}

export function parsePushMessage(raw: string): PushMessagePayload {
  try {
    const payload = JSON.parse(raw) as PushMessagePayload;
    return {
      type: payload.type ?? PUSH_MESSAGE_TYPE.MESSAGE,
      source: payload.source ?? PUSH_MESSAGE_SOURCE.BACKEND,
      messageId: payload.messageId,
      category: payload.category,
      title: payload.title,
      message: payload.message ?? '',
      content: payload.content,
      data: payload.data ?? null,
      path: payload.path,
      timestamp: payload.timestamp ?? Date.now()
    };
  } catch {
    return {
      type: PUSH_MESSAGE_TYPE.MESSAGE,
      source: PUSH_MESSAGE_SOURCE.BACKEND,
      message: raw,
      data: null,
      timestamp: Date.now()
    };
  }
}

export function shouldAppendNotice(payload: PushMessagePayload) {
  return messageCenterTypes.has(payload.type ?? PUSH_MESSAGE_TYPE.MESSAGE);
}

export function resolvePushTitle(payload: PushMessagePayload) {
  if (payload.title) {
    return payload.title;
  }
  const category = resolvePushCategory(payload);
  if (category === PUSH_MESSAGE_SOURCE.NOTICE) {
    return '通知公告消息';
  }
  if (category === PUSH_MESSAGE_SOURCE.WORKFLOW) {
    return '工作流消息';
  }
  return '系统消息';
}

export function resolvePushContent(payload: PushMessagePayload) {
  return payload.content || payload.data?.noticeContent || payload.message || '';
}

export function resolvePushToast(payload: PushMessagePayload) {
  return payload.message || payload.content || payload.data?.noticeContent || resolvePushTitle(payload);
}

import { useUserStore } from '@/store';
import { syncAppBadges } from '@/utils/app-badges';
import { getToken } from '@/utils/auth';
import { getEnvBaseUrl } from '@/utils/index';
import { appendPushMessage, countUnreadMessages, syncMessageTabbarBadge } from '@/utils/message-center';
import { parsePushMessage, shouldAppendNotice, type PushMessagePayload } from '@/utils/push-message';

export type PushTransport = 'sse' | 'websocket';

const KICKED_MESSAGE = 'kicked';
const HEARTBEAT_MESSAGE = 'ping';
const PONG_MESSAGE = 'pong';
const DEFAULT_PUSH_PATH = '/resource/message';
const MAX_RECONNECT_COUNT = 5;
export const PUSH_MESSAGE_EVENT = 'plus-app:push-message';

let socketTask: UniApp.SocketTask | undefined;
let sseRequestTask: any;
let heartbeatTimer: ReturnType<typeof setInterval> | undefined;
let pongTimer: ReturnType<typeof setTimeout> | undefined;
let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
let reconnectCount = 0;
let manuallyClosed = false;
let activeTransport: PushTransport | undefined;
let sseTextBuffer = '';
let pendingBytes: number[] = [];
let connectionVersion = 0;
let connectionActive = false;

function messageEnabled() {
  return import.meta.env.VITE_APP_MESSAGE_ENABLED !== 'false';
}

function messagePath() {
  return import.meta.env.VITE_APP_MESSAGE_PATH || DEFAULT_PUSH_PATH;
}

function messageTransport(): PushTransport {
  const transport = String(import.meta.env.VITE_APP_MESSAGE_TRANSPORT || 'sse').toLowerCase();
  return transport === 'websocket' ? 'websocket' : 'sse';
}

function buildHttpUrl(path: string) {
  const baseUrl = getEnvBaseUrl().replace(/\/$/, '');
  const token = getToken();
  const query = [
    `Authorization=${encodeURIComponent(`Bearer ${token}`)}`,
    `clientid=${encodeURIComponent(import.meta.env.VITE_APP_CLIENT_ID)}`
  ].join('&');
  return `${baseUrl}${path}${path.includes('?') ? '&' : '?'}${query}`;
}

function buildWsUrl(path: string) {
  let url = buildHttpUrl(path);
  // #ifdef H5
  if (url.startsWith('/')) {
    url = new URL(url, location.origin).href;
  }
  // #endif
  return url.replace(/^https?:\/\//i, value =>
    value.toLowerCase() === 'https://' ? 'wss://' : 'ws://'
  );
}

function clearTimers() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = undefined;
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = undefined;
  }
  if (pongTimer) {
    clearTimeout(pongTimer);
    pongTimer = undefined;
  }
}

function resetConnectionState() {
  socketTask = undefined;
  sseRequestTask = undefined;
  sseTextBuffer = '';
  pendingBytes = [];
  connectionActive = false;
}

function scheduleReconnect(version = connectionVersion) {
  if (manuallyClosed || reconnectTimer || !getToken() || reconnectCount >= MAX_RECONNECT_COUNT) {
    return;
  }
  reconnectCount += 1;
  reconnectTimer = setTimeout(
    () => {
      if (version !== connectionVersion || manuallyClosed) {
        return;
      }
      reconnectTimer = undefined;
      initPush({ transport: activeTransport });
    },
    Math.min(30000, 1000 * reconnectCount * reconnectCount)
  );
}

function notifyPushMessage(payload: PushMessagePayload) {
  uni.$emit(PUSH_MESSAGE_EVENT, payload);
}

function handlePushMessage(raw: string) {
  if (!raw || raw === PONG_MESSAGE) {
    return;
  }
  if (raw === KICKED_MESSAGE) {
    closePush();
    return;
  }
  const payload = parsePushMessage(raw);
  if (!shouldAppendNotice(payload)) {
    return;
  }
  const userId = useUserStore().userInfo.userId;
  const box = appendPushMessage(userId, payload);
  syncMessageTabbarBadge(countUnreadMessages(userId, box));
  notifyPushMessage(payload);
  syncAppBadges({ force: true });
}

function startHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
  }
  heartbeatTimer = setInterval(() => {
    if (!socketTask || pongTimer) {
      return;
    }
    const version = connectionVersion;
    socketTask.send({ data: HEARTBEAT_MESSAGE });
    pongTimer = setTimeout(() => {
      if (version !== connectionVersion) {
        return;
      }
      socketTask?.close({ code: 4000, reason: 'Heartbeat timeout' });
      resetConnectionState();
      clearTimers();
      scheduleReconnect(version);
    }, 2000);
  }, 10000);
}

function initWebSocketPush(url: string) {
  const version = connectionVersion;
  socketTask = uni.connectSocket({ url, complete: () => undefined });
  socketTask.onOpen(() => {
    if (version !== connectionVersion) {
      return;
    }
    reconnectCount = 0;
    startHeartbeat();
  });
  socketTask.onMessage(event => {
    if (version !== connectionVersion) {
      return;
    }
    const message = String(event.data || '');
    if (message === PONG_MESSAGE && pongTimer) {
      clearTimeout(pongTimer);
      pongTimer = undefined;
    }
    handlePushMessage(message);
  });
  socketTask.onClose(() => {
    if (version !== connectionVersion) {
      return;
    }
    resetConnectionState();
    clearTimers();
    scheduleReconnect(version);
  });
  socketTask.onError(() => {
    if (version !== connectionVersion) {
      return;
    }
    resetConnectionState();
    clearTimers();
    scheduleReconnect(version);
  });
}

function decodeUtf8Bytes(bytes: number[]) {
  if (!bytes.length) {
    return '';
  }
  const encoded = bytes.map(item => `%${item.toString(16).padStart(2, '0')}`).join('');
  try {
    return decodeURIComponent(encoded);
  } catch {
    return String.fromCharCode(...bytes);
  }
}

function splitCompleteUtf8Bytes(bytes: number[]) {
  let index = 0;
  while (index < bytes.length) {
    const byte = bytes[index];
    let size = 1;
    if (byte >= 0xf0) {
      size = 4;
    } else if (byte >= 0xe0) {
      size = 3;
    } else if (byte >= 0xc0) {
      size = 2;
    }
    if (index + size > bytes.length) {
      break;
    }
    index += size;
  }
  return {
    complete: bytes.slice(0, index),
    pending: bytes.slice(index)
  };
}

function decodeChunk(buffer: ArrayBuffer) {
  const bytes = [...pendingBytes, ...Array.from(new Uint8Array(buffer))];
  const { complete, pending } = splitCompleteUtf8Bytes(bytes);
  pendingBytes = pending;
  return decodeUtf8Bytes(complete);
}

function processSseBlock(block: string) {
  const lines = block.split('\n');
  let eventName = '';
  const dataLines: string[] = [];
  for (const line of lines) {
    if (!line || line.startsWith(':')) {
      continue;
    }
    const colonIndex = line.indexOf(':');
    const field = colonIndex >= 0 ? line.slice(0, colonIndex) : line;
    const value = colonIndex >= 0 ? line.slice(colonIndex + 1).replace(/^ /, '') : '';
    if (field === 'event') {
      eventName = value;
    }
    if (field === 'data') {
      dataLines.push(value);
    }
  }
  const data = dataLines.join('\n');
  if (data) {
    handlePushMessage(data);
    return;
  }
  if (eventName === KICKED_MESSAGE) {
    handlePushMessage(KICKED_MESSAGE);
  }
}

function processSseChunk(text: string) {
  sseTextBuffer = `${sseTextBuffer}${text}`.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  let separatorIndex = sseTextBuffer.indexOf('\n\n');
  while (separatorIndex >= 0) {
    const block = sseTextBuffer.slice(0, separatorIndex);
    sseTextBuffer = sseTextBuffer.slice(separatorIndex + 2);
    processSseBlock(block);
    separatorIndex = sseTextBuffer.indexOf('\n\n');
  }
}

function initMiniProgramSsePush(url: string) {
  const version = connectionVersion;
  const wxApi = (globalThis as any).wx;
  if (!wxApi?.request) {
    initWebSocketPush(buildWsUrl(messagePath()));
    return;
  }
  sseTextBuffer = '';
  pendingBytes = [];
  sseRequestTask = wxApi.request({
    url,
    method: 'GET',
    enableChunked: true,
    header: {
      Accept: 'text/event-stream'
    },
    success: () => undefined,
    fail: () => {
      if (version === connectionVersion) {
        resetConnectionState();
        scheduleReconnect(version);
      }
    },
    complete: () => {
      if (!manuallyClosed && version === connectionVersion) {
        resetConnectionState();
        scheduleReconnect(version);
      }
    }
  });
  sseRequestTask?.onChunkReceived?.((event: { data: ArrayBuffer }) => {
    if (version !== connectionVersion) {
      return;
    }
    processSseChunk(decodeChunk(event.data));
  });
}

function initH5SsePush(url: string) {
  const version = connectionVersion;
  // #ifdef H5
  const source = new EventSource(url);
  sseRequestTask = source;
  source.onopen = () => {
    if (version !== connectionVersion) {
      return;
    }
    reconnectCount = 0;
  };
  source.onmessage = event => {
    if (version !== connectionVersion) {
      return;
    }
    handlePushMessage(event.data);
  };
  source.onerror = () => {
    if (version !== connectionVersion) {
      return;
    }
    source.close();
    resetConnectionState();
    scheduleReconnect(version);
  };
  // #endif

  // #ifndef H5
  initMiniProgramSsePush(url);
  // #endif
}

export function initPush(options: { transport?: PushTransport } = {}) {
  if (connectionActive && !options.transport) {
    return;
  }
  closePush();
  if (!messageEnabled() || !getToken()) {
    return;
  }
  manuallyClosed = false;
  connectionVersion += 1;
  connectionActive = true;
  activeTransport = options.transport || messageTransport();
  const path = messagePath();
  if (activeTransport === 'websocket') {
    initWebSocketPush(buildWsUrl(path));
    return;
  }
  initH5SsePush(buildHttpUrl(path));
}

export function closePush() {
  manuallyClosed = true;
  connectionVersion += 1;
  clearTimers();
  socketTask?.close({});
  sseRequestTask?.abort?.();
  sseRequestTask?.close?.();
  resetConnectionState();
}

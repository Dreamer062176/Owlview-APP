<script lang="ts" setup>
import type { PushMessagePayload } from '@/utils/push-message';
import { useUserStore } from '@/store';
import {
  appendPushMessage,
  countUnreadMessages,
  flattenMessageBox,
  getMessageBox,
  getMessagesByTab,
  syncMessageTabbarBadge,
  type MessageBoxVO,
  type MessageTab,
  type MessageVO
} from '@/utils/message-center';
import { isMessageRead, markMessageRead, markMessageReadBatch } from '@/utils/message-read';
import { PUSH_MESSAGE_EVENT } from '@/utils/push';
import { toast } from '@/utils/ui';
import { appendQuery } from '@/utils/url';

definePage({ style: { navigationBarTitleText: '消息', enablePullDownRefresh: true } });

const activeTab = ref<MessageTab>('workflow');
const box = ref<MessageBoxVO>({});
const loading = ref(false);
const loaded = ref(false);
const readVersion = ref(0);
const userStore = useUserStore();
let pushRefreshTimer: ReturnType<typeof setTimeout> | undefined;
const tabs: Array<{ label: string; value: MessageTab }> = [
  { label: '工作流', value: 'workflow' },
  { label: '系统', value: 'system' },
  { label: '通知', value: 'notice' }
];

const messages = computed(() => {
  readVersion.value;
  return getMessagesByTab(box.value, activeTab.value);
});

const allMessages = computed(() => flattenMessageBox(box.value));

const unreadCount = computed(() => {
  readVersion.value;
  return countUnreadMessages(userStore.userInfo.userId, box.value);
});

const messageTabs = computed(() =>
  tabs.map(tab => ({
    ...tab,
    count: getMessagesByTab(box.value, tab.value).length,
    dot: tabUnreadCount(tab.value) > 0
  }))
);

function tabUnreadCount(value: MessageTab) {
  readVersion.value;
  const userId = userStore.userInfo.userId;
  return getMessagesByTab(box.value, value).filter(item => !isMessageRead(userId, item.messageId)).length;
}

function messageRead(item: MessageVO) {
  readVersion.value;
  return isMessageRead(userStore.userInfo.userId, item.messageId);
}

async function loadBox() {
  loading.value = true;
  try {
    box.value = await getMessageBox();
    syncMessageTabbarBadge(unreadCount.value);
    loaded.value = true;
  } catch {
    box.value = {};
    toast('消息加载失败');
  } finally {
    loading.value = false;
  }
}

function schedulePushRefresh(payload?: PushMessagePayload) {
  if (payload) {
    box.value = appendPushMessage(userStore.userInfo.userId, payload, box.value);
    syncMessageTabbarBadge(unreadCount.value);
    loaded.value = true;
  }
  if (pushRefreshTimer) {
    clearTimeout(pushRefreshTimer);
  }
  pushRefreshTimer = setTimeout(() => {
    pushRefreshTimer = undefined;
    loadBox();
  }, 300);
}

function changeTab(value: string) {
  if (!tabs.some(item => item.value === value)) {
    return;
  }
  activeTab.value = value as MessageTab;
}

function openMessage(item: MessageVO) {
  markMessageRead(userStore.userInfo.userId, item.messageId);
  readVersion.value += 1;
  syncMessageTabbarBadge(unreadCount.value);
  uni.navigateTo({ url: appendQuery('/pages/message/detail', { id: item.messageId }) });
}

function readAll() {
  const ids = allMessages.value
    .map(item => item.messageId)
    .filter((item): item is string | number => item !== undefined && item !== null);
  markMessageReadBatch(userStore.userInfo.userId, ids);
  readVersion.value += 1;
  syncMessageTabbarBadge(unreadCount.value);
  toast('已全部标记');
}

onShow(loadBox);
onMounted(() => {
  uni.$on(PUSH_MESSAGE_EVENT, schedulePushRefresh);
});
onUnmounted(() => {
  if (pushRefreshTimer) {
    clearTimeout(pushRefreshTimer);
  }
  uni.$off(PUSH_MESSAGE_EVENT, schedulePushRefresh);
});
onPullDownRefresh(async () => {
  await loadBox();
  uni.stopPullDownRefresh();
});
</script>

<template>
  <view class="page">
    <view class="head">
      <view>
        <view class="title">消息中心</view>
        <view class="desc">{{ unreadCount ? `${unreadCount} 条未读消息` : '暂无未读消息' }}</view>
      </view>
      <button v-if="unreadCount" class="read-all" @tap="readAll">全部已读</button>
    </view>

    <view class="message-tabs-wrap">
      <app-segment-tabs :model-value="activeTab" :tabs="messageTabs" @change="changeTab" />
    </view>

    <app-empty v-if="loading" text="消息加载中..." />
    <app-empty v-else-if="!loaded" text="暂无消息" />
    <app-empty v-else-if="!messages.length && !loading" text="暂无消息" />
    <view
      v-for="item in messages"
      :key="item.messageId"
      class="message-card"
      :class="{ read: messageRead(item) }"
      @tap="openMessage(item)"
    >
      <view class="message-top">
        <view class="message-title">
          <text v-if="!messageRead(item)" class="unread-dot" />
          {{ item.title || item.source || '消息' }}
        </view>
        <app-status-tag :text="messageRead(item) ? '已读' : '未读'" :tone="messageRead(item) ? 'muted' : 'primary'" />
      </view>
      <view class="message-desc">{{ item.message || item.content || '-' }}</view>
      <view class="message-time">{{ item.createTime || '-' }}</view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-bottom: 24rpx;
}
.head > view:first-child {
  min-width: 0;
}
.title {
  overflow: hidden;
  color: #17233d;
  font-size: 40rpx;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.desc {
  margin-top: 8rpx;
  color: #8a93a5;
  font-size: 24rpx;
}
.read-all {
  flex-shrink: 0;
  width: 152rpx;
  height: 60rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #eef6ff;
  color: #1769e0;
  font-size: 24rpx;
  line-height: 60rpx;
}
.message-tabs-wrap {
  margin-bottom: 28rpx;
}
.message-card {
  margin-bottom: 18rpx;
  padding: 30rpx;
  border-radius: 24rpx;
  background: #fff;
}
.message-card.read {
  opacity: 0.72;
}
.message-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}
.message-title {
  display: -webkit-box;
  flex: 1;
  overflow: hidden;
  min-width: 0;
  color: #17233d;
  font-size: 30rpx;
  font-weight: 700;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}
.unread-dot {
  display: inline-block;
  width: 12rpx;
  height: 12rpx;
  margin-right: 10rpx;
  border-radius: 50%;
  background: #e5484d;
  vertical-align: 4rpx;
}
.message-desc {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 14rpx;
  color: #667085;
  font-size: 26rpx;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow-wrap: anywhere;
}
.message-time {
  overflow: hidden;
  margin-top: 12rpx;
  color: #98a2b3;
  font-size: 22rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

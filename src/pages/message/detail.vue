<script lang="ts" setup>
import { useUserStore } from '@/store';
import {
  countUnreadMessages,
  flattenMessageBox,
  getMessageBox,
  navigateMessageTarget,
  syncMessageTabbarBadge,
  type MessageVO
} from '@/utils/message-center';
import { markMessageRead } from '@/utils/message-read';
import { toast } from '@/utils/ui';
import { safeDecodeURIComponent } from '@/utils/url';

definePage({ style: { navigationBarTitleText: '消息详情' } });

const userStore = useUserStore();
const loading = ref(false);
const message = ref<MessageVO>();
const messageId = ref('');

const messageContent = computed(() => message.value?.message || message.value?.content || '-');
const hasTarget = computed(() => Boolean(message.value?.path));

function categoryText(item?: MessageVO) {
  const value = item?.category || item?.type || item?.source;
  return value ? String(value) : '消息';
}

async function loadMessage() {
  if (!messageId.value) {
    toast('消息不存在');
    return;
  }
  loading.value = true;
  try {
    const box = await getMessageBox();
    const current = flattenMessageBox(box).find(item => String(item.messageId) === messageId.value);
    if (!current) {
      message.value = undefined;
      toast('消息不存在或已过期');
      return;
    }
    message.value = current;
    markMessageRead(userStore.userInfo.userId, current.messageId);
    syncMessageTabbarBadge(countUnreadMessages(userStore.userInfo.userId, box));
  } catch {
    message.value = undefined;
    toast('消息加载失败');
  } finally {
    loading.value = false;
  }
}

function openTarget() {
  navigateMessageTarget(message.value?.path);
}

onLoad(options => {
  messageId.value = safeDecodeURIComponent(String(options?.id || ''));
  loadMessage();
});
</script>

<template>
  <view class="page">
    <view v-if="loading" class="empty">消息加载中...</view>
    <view v-else-if="!message" class="empty">消息不存在或已过期</view>
    <template v-else>
      <view class="detail-card">
        <view class="message-tag">{{ categoryText(message) }}</view>
        <view class="title">{{ message.title || message.source || '消息' }}</view>
        <view class="meta">{{ message.createTime || '-' }}</view>
        <view class="content">{{ messageContent }}</view>
      </view>

      <view class="info-card">
        <view class="info-row">
          <text class="label">来源</text>
          <text class="value">{{ message.source || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="label">消息ID</text>
          <text class="value">{{ message.messageId }}</text>
        </view>
      </view>

      <button v-if="hasTarget" class="primary-btn" @tap="openTarget">打开相关页面</button>
    </template>
  </view>
</template>

<style lang="scss" scoped>
.empty {
  padding: 120rpx 0;
}
.detail-card,
.info-card {
  border-radius: 24rpx;
  background: #fff;
  box-shadow: 0 12rpx 32rpx rgba(23, 35, 61, 0.05);
}
.detail-card {
  padding: 34rpx;
}
.message-tag {
  display: inline-flex;
  height: 44rpx;
  align-items: center;
  padding: 0 18rpx;
  border-radius: 999rpx;
  background: #eef6ff;
  color: #1769e0;
  font-size: 22rpx;
  font-weight: 700;
}
.title {
  margin-top: 24rpx;
  color: #17233d;
  font-size: 36rpx;
  font-weight: 800;
  line-height: 1.35;
}
.meta {
  margin-top: 14rpx;
  color: #98a2b3;
  font-size: 24rpx;
}
.content {
  margin-top: 30rpx;
  color: #344054;
  font-size: 28rpx;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}
.info-card {
  margin-top: 22rpx;
  overflow: hidden;
}
.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
  padding: 28rpx 30rpx;
  border-bottom: 1rpx solid #eef1f6;
}
.info-row:last-child {
  border-bottom: 0;
}
.label {
  flex-shrink: 0;
  color: #8a93a5;
  font-size: 26rpx;
}
.value {
  min-width: 0;
  flex: 1;
  color: #17233d;
  font-size: 26rpx;
  text-align: right;
  word-break: break-all;
}
.primary-btn {
  height: 88rpx;
  margin-top: 28rpx;
  border-radius: 999rpx;
  background: #1769e0;
  color: #fff;
  font-size: 30rpx;
  font-weight: 700;
  line-height: 88rpx;
}
</style>

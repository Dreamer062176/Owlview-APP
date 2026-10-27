<script lang="ts" setup>
import { navigateMessageTarget, toMessageVO } from '@/utils/message-center';
import { PUSH_MESSAGE_EVENT } from '@/utils/push';
import { resolvePushContent, resolvePushTitle, type PushMessagePayload } from '@/utils/push-message';
import { getStatusBarHeight } from '@/utils/system-info';
import { appendQuery } from '@/utils/url';

const visible = ref(false);
const notice = ref<PushMessagePayload>();
const statusBarHeight = ref(0);
let hideTimer: ReturnType<typeof setTimeout> | undefined;

const noticeStyle = computed(() => ({
  top: `${statusBarHeight.value + 8}px`
}));

const noticeTitle = computed(() => (notice.value ? resolvePushTitle(notice.value) : '新消息'));
const noticeContent = computed(() => {
  if (!notice.value) {
    return '';
  }
  return resolvePushContent(notice.value) || noticeTitle.value;
});

function resetHideTimer() {
  if (hideTimer) {
    clearTimeout(hideTimer);
  }
  hideTimer = setTimeout(() => {
    visible.value = false;
    hideTimer = undefined;
  }, 4200);
}

function showNotice(payload: PushMessagePayload) {
  notice.value = payload;
  visible.value = true;
  resetHideTimer();
}

function closeNotice() {
  visible.value = false;
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = undefined;
  }
}

function openNotice() {
  const payload = notice.value;
  closeNotice();
  if (!payload) {
    return;
  }
  if (payload.path) {
    navigateMessageTarget(payload.path);
    return;
  }
  const message = toMessageVO(payload);
  if (message.messageId) {
    uni.navigateTo({ url: appendQuery('/pages/message/detail', { id: message.messageId }) });
    return;
  }
  uni.navigateTo({ url: '/pages/message/index' });
}

onMounted(() => {
  statusBarHeight.value = getStatusBarHeight();
  uni.$on(PUSH_MESSAGE_EVENT, showNotice);
});

onUnmounted(() => {
  closeNotice();
  uni.$off(PUSH_MESSAGE_EVENT, showNotice);
});
</script>

<template>
  <view v-if="notice" class="push-notice-wrap" :class="{ show: visible }" :style="noticeStyle" @tap="openNotice">
    <view class="push-notice">
      <view class="notice-icon">
        <view class="i-carbon-notification-new text-19px" />
      </view>
      <view class="notice-body">
        <view class="notice-title">{{ noticeTitle }}</view>
        <view class="notice-content">{{ noticeContent }}</view>
      </view>
      <view class="notice-arrow i-carbon-chevron-right text-18px" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.push-notice-wrap {
  position: fixed;
  right: 24rpx;
  left: 24rpx;
  z-index: 1400;
  pointer-events: none;
  opacity: 0;
  transform: translateY(-140%);
  transition:
    opacity 180ms ease,
    transform 220ms ease;
}

.push-notice-wrap.show {
  pointer-events: auto;
  opacity: 1;
  transform: translateY(0);
}

.push-notice {
  display: flex;
  min-height: 108rpx;
  align-items: center;
  gap: 18rpx;
  box-sizing: border-box;
  padding: 18rpx 22rpx;
  border: 1rpx solid rgba(224, 231, 241, 0.92);
  border-radius: 18rpx;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 18rpx 48rpx rgba(17, 24, 39, 0.16);
}

.notice-icon {
  display: grid;
  width: 56rpx;
  height: 56rpx;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: #eef6ff;
  color: #1769e0;
}

.notice-body {
  min-width: 0;
  flex: 1;
}

.notice-title {
  color: #17233d;
  font-size: 28rpx;
  font-weight: 800;
  line-height: 1.25;
}

.notice-content {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 6rpx;
  color: #667085;
  font-size: 24rpx;
  line-height: 1.35;
  text-overflow: ellipsis;
  word-break: break-word;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.notice-arrow {
  flex-shrink: 0;
  color: #98a2b3;
}
</style>

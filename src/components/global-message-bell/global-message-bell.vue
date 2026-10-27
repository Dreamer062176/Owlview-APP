<script lang="ts" setup>
import { useUserStore } from '@/store';
import { countUnreadMessages, getMessageBox, syncMessageTabbarBadge } from '@/utils/message-center';
import { getWindowMetrics, rpxToPx } from '@/utils/system-info';

const hiddenRoutes = ['/pages/login/login', '/pages/message/index'];
const positionStorageKey = 'plus-app-message-bell-position';
const bellSizeRpx = 72;
const edgeGapRpx = 30;
const defaultBottomRpx = 320;
const mineDefaultBottomRpx = 360;

interface BellPosition {
  left: number;
  top: number;
}

const userStore = useUserStore();
const unreadCount = ref(0);
const visible = ref(false);
const currentRoute = ref('');
const bellPosition = ref<BellPosition>();
const touchStart = reactive({
  x: 0,
  y: 0,
  left: 0,
  top: 0
});
const suppressTap = ref(false);
let hasMoved = false;

const bellStyle = computed(() => {
  const position = bellPosition.value || getDefaultPosition();
  return {
    left: `${position.left}px`,
    top: `${position.top}px`
  };
});

function getBounds() {
  const windowInfo = getWindowMetrics();
  const safeAreaBottom = windowInfo.safeArea?.bottom || windowInfo.windowHeight;
  const bottomInset = Math.max(0, windowInfo.windowHeight - safeAreaBottom);
  const gap = rpxToPx(edgeGapRpx);
  return {
    width: windowInfo.windowWidth,
    height: windowInfo.windowHeight,
    size: rpxToPx(bellSizeRpx),
    gap,
    bottomGap: gap + bottomInset
  };
}

function clampPosition(position: BellPosition) {
  const bounds = getBounds();
  return {
    left: Math.min(Math.max(position.left, bounds.gap), bounds.width - bounds.size - bounds.gap),
    top: Math.min(Math.max(position.top, bounds.gap), bounds.height - bounds.size - bounds.bottomGap)
  };
}

function getDefaultPosition() {
  const bounds = getBounds();
  const bottomRpx = currentRoute.value === '/pages/mine/index' ? mineDefaultBottomRpx : defaultBottomRpx;
  return clampPosition({
    left: bounds.width - bounds.size - bounds.gap,
    top: bounds.height - bounds.size - rpxToPx(bottomRpx)
  });
}

function getSavedPosition() {
  const value = uni.getStorageSync(positionStorageKey) as Partial<BellPosition> | '';
  if (!value || typeof value.left !== 'number' || typeof value.top !== 'number') {
    return undefined;
  }
  return clampPosition({ left: value.left, top: value.top });
}

function refreshPosition() {
  bellPosition.value = getSavedPosition() || getDefaultPosition();
}

function currentRoutePath() {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1];
  return current?.route ? `/${current.route}` : '';
}

function refreshVisible() {
  const route = currentRoutePath();
  currentRoute.value = route;
  visible.value = Boolean(route && !hiddenRoutes.includes(route));
  if (visible.value) {
    refreshPosition();
  }
}

async function refreshUnread() {
  refreshVisible();
  if (!visible.value || !userStore.userInfo.userId) {
    unreadCount.value = 0;
    visible.value = false;
    return;
  }
  const box = await getMessageBox({ hideErrorToast: true });
  unreadCount.value = countUnreadMessages(userStore.userInfo.userId, box);
  syncMessageTabbarBadge(unreadCount.value);
}

function openMessageCenter() {
  if (suppressTap.value) {
    suppressTap.value = false;
    return;
  }
  uni.navigateTo({ url: '/pages/message/index' });
}

function handleTouchStart(event: TouchEvent) {
  const touch = event.touches[0];
  const position = bellPosition.value || getDefaultPosition();
  touchStart.x = touch.clientX;
  touchStart.y = touch.clientY;
  touchStart.left = position.left;
  touchStart.top = position.top;
  hasMoved = false;
}

function handleTouchMove(event: TouchEvent) {
  const touch = event.touches[0];
  const deltaX = touch.clientX - touchStart.x;
  const deltaY = touch.clientY - touchStart.y;
  if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
    hasMoved = true;
  }
  bellPosition.value = clampPosition({
    left: touchStart.left + deltaX,
    top: touchStart.top + deltaY
  });
}

function handleTouchEnd() {
  if (bellPosition.value) {
    uni.setStorageSync(positionStorageKey, bellPosition.value);
  }
  if (hasMoved) {
    suppressTap.value = true;
    setTimeout(() => {
      suppressTap.value = false;
    }, 350);
  }
}

onShow(refreshUnread);
</script>

<template>
  <view
    v-if="visible"
    class="global-message-bell"
    :style="bellStyle"
    @tap="openMessageCenter"
    @touchstart="handleTouchStart"
    @touchmove.stop.prevent="handleTouchMove"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchEnd"
  >
    <view class="i-carbon-notification text-20px" />
    <text v-if="unreadCount" class="message-badge">{{ unreadCount > 99 ? '99+' : unreadCount }}</text>
  </view>
</template>

<style lang="scss" scoped>
.global-message-bell {
  position: fixed;
  z-index: 999;
  display: grid;
  width: 72rpx;
  height: 72rpx;
  place-items: center;
  border: 1rpx solid #eef1f6;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.96);
  color: #1769e0;
  box-shadow: 0 12rpx 30rpx rgba(23, 35, 61, 0.12);
}

.message-badge {
  position: absolute;
  top: -8rpx;
  right: -12rpx;
  min-width: 30rpx;
  height: 30rpx;
  box-sizing: border-box;
  padding: 0 8rpx;
  border: 2rpx solid #fff;
  border-radius: 999rpx;
  background: #e5484d;
  color: #fff;
  font-size: 18rpx;
  font-weight: 700;
  line-height: 28rpx;
  text-align: center;
}
</style>

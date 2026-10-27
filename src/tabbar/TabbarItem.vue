<script setup lang="ts">
import type { CustomTabBarItem } from './types';

defineProps<{
  item: CustomTabBarItem;
  index: number;
  isBulge?: boolean;
}>();
</script>

<template>
  <view class="tabbar-item" :class="{ 'is-bulge': isBulge }">
    <view class="tabbar-icon" :class="item.icon" />
    <view v-if="!isBulge" class="tabbar-text">
      {{ item.text }}
    </view>
    <!-- 角标显示 -->
    <view v-if="item.badge" class="tabbar-badge-wrap">
      <template v-if="item.badge === 'dot'">
        <view class="tabbar-dot" />
      </template>
      <template v-else>
        <view class="tabbar-badge">
          {{ item.badge > 99 ? '99+' : item.badge }}
        </view>
      </template>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.tabbar-item {
  position: relative;
  display: flex;
  min-width: 0;
  height: 56px;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 3px;
  text-align: center;
}

.tabbar-item.is-bulge {
  height: auto;
}

.tabbar-icon {
  width: 26px;
  height: 26px;
  font-size: 26px;
  line-height: 1;
}

.tabbar-item.is-bulge .tabbar-icon {
  width: 80px;
  height: 80px;
  font-size: 80px;
}

.tabbar-text {
  max-width: 72px;
  overflow: hidden;
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tabbar-badge-wrap {
  position: absolute;
  top: 3px;
  right: 4px;
}

.tabbar-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f56c6c;
}

.tabbar-badge {
  min-width: 20px;
  height: 20px;
  box-sizing: border-box;
  padding: 0 6px;
  border-radius: 999px;
  background: #f56c6c;
  color: #fff;
  font-size: 11px;
  line-height: 20px;
  text-align: center;
}
</style>

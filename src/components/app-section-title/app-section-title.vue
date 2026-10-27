<script lang="ts" setup>
defineProps<{
  title: string;
  extra?: string | number;
}>();
</script>

<template>
  <view class="section-title app-section-title">
    <text>{{ title }}</text>
    <slot name="extra">
      <text v-if="extra !== undefined && extra !== ''" class="app-section-extra">{{ extra }}</text>
    </slot>
  </view>
</template>

<style lang="scss" scoped>
.app-section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin: 34rpx 0 18rpx;
}

.app-section-title > text:first-child {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-section-extra {
  flex-shrink: 0;
  color: #98a2b3;
  font-size: 24rpx;
  font-weight: 500;
}
</style>

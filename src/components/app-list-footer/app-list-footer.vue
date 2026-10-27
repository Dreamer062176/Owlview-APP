<script lang="ts" setup>
withDefaults(
  defineProps<{
    loading?: boolean;
    hasMore?: boolean;
    visible?: boolean;
  }>(),
  {
    loading: false,
    hasMore: false,
    visible: true
  }
);
</script>

<template>
  <view v-if="visible" class="load-tip">
    <text v-if="loading">加载中...</text>
    <text v-else-if="hasMore">上拉加载更多</text>
    <text v-else>没有更多了</text>
  </view>
</template>

<style lang="scss" scoped>
.load-tip {
  padding: 24rpx 0;
  color: #98a2b3;
  font-size: 24rpx;
  text-align: center;
}
</style>

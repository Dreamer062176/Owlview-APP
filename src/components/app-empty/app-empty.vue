<script lang="ts" setup>
withDefaults(
  defineProps<{
    text?: string;
  }>(),
  {
    text: '暂无数据'
  }
);
</script>

<template>
  <view class="empty">{{ text }}</view>
</template>

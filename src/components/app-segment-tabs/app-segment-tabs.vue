<script lang="ts" setup>
export interface AppSegmentTab {
  label: string;
  value: string;
  count?: string | number;
  dot?: boolean;
}

withDefaults(
  defineProps<{
    modelValue: string;
    tabs: AppSegmentTab[];
    variant?: 'pill' | 'block';
  }>(),
  {
    variant: 'pill'
  }
);

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void;
  (event: 'change', value: string): void;
}>();

function choose(value: string) {
  emit('update:modelValue', value);
  emit('change', value);
}
</script>

<template>
  <view class="tabs app-segment-tabs" :class="`is-${variant} count-${tabs.length}`">
    <view
      v-for="tab in tabs"
      :key="tab.value"
      class="tab"
      :class="{ active: modelValue === tab.value }"
      @tap="choose(tab.value)"
    >
      {{ tab.label }}
      <text v-if="tab.count !== undefined" class="app-tab-count">{{ tab.count }}</text>
      <text v-if="tab.dot" class="app-tab-dot" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.app-segment-tabs.count-2 {
  grid-template-columns: repeat(2, 1fr);
}

.app-segment-tabs.count-3 {
  grid-template-columns: repeat(3, 1fr);
}

.app-segment-tabs.count-4 {
  grid-template-columns: repeat(4, 1fr);
}

.app-segment-tabs.is-block {
  gap: 10rpx;
  border-radius: 20rpx;
}

.app-segment-tabs.is-block .tab {
  height: 66rpx;
  border-radius: 16rpx;
  font-weight: 800;
  line-height: 66rpx;
}

.app-tab-count {
  margin-left: 8rpx;
  color: inherit;
  font-size: 22rpx;
}

.app-tab-dot {
  position: absolute;
  top: 14rpx;
  right: 24rpx;
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: #e5484d;
}
</style>

<script lang="ts" setup>
import type { FlowTaskVO } from '@/api/workflow/task';

const props = withDefaults(
  defineProps<{
    tasks: FlowTaskVO[];
    title?: string;
  }>(),
  {
    title: '流程进度'
  }
);

const waitingTasks = computed(() => props.tasks.filter(item => item.flowStatus === 'pending'));
const finishedTasks = computed(() => props.tasks.filter(item => item.flowStatus !== 'pending'));
const orderedTasks = computed(() => {
  const finished = finishedTasks.value;
  return finished.map((_, index) => finished[finished.length - index - 1]).concat(waitingTasks.value);
});
const totalCount = computed(() => orderedTasks.value.length);
const finishedCount = computed(() => finishedTasks.value.length);
const expanded = ref(false);
const isLongFlow = computed(() => totalCount.value > 6);
const progressPercent = computed(() => {
  if (!totalCount.value) {
    return 0;
  }
  return Math.round((finishedCount.value / totalCount.value) * 100);
});

function statusText(item: FlowTaskVO) {
  if (item.flowStatusName) {
    return item.flowStatusName;
  }
  const textMap: Record<string, string> = {
    back: '已驳回',
    cancel: '已撤销',
    finish: '已完成',
    invalid: '已作废',
    pass: '已通过',
    termination: '已终止',
    pending: '待处理',
    auto_pass: '自动审批',
    take_back: '已拿回',
    copy: '抄送'
  };
  return item.flowStatus ? textMap[item.flowStatus] || item.flowStatus : '已处理';
}

function statusClass(item: FlowTaskVO) {
  if (item.flowStatus === 'pending') {
    return 'waiting';
  }
  if (['back', 'cancel', 'invalid', 'termination'].includes(String(item.flowStatus))) {
    return 'danger';
  }
  return 'done';
}

function displayUser(item: FlowTaskVO) {
  return item.approverName || item.approver || item.createByName || item.assigneeNames || '-';
}

function displayTime(item: FlowTaskVO) {
  return item.updateTime || item.createTime || '-';
}

function toggleExpanded() {
  expanded.value = !expanded.value;
}
</script>

<template>
  <view v-if="tasks.length" class="progress-card">
    <view class="progress-head">
      <view class="section-title">{{ title }}</view>
      <view class="percent">{{ progressPercent }}%</view>
    </view>
    <view class="summary-row">
      <view class="summary-item">
        <view class="summary-value">{{ waitingTasks.length }}</view>
        <view class="summary-label">待处理</view>
      </view>
      <view class="summary-item">
        <view class="summary-value">{{ finishedCount }}</view>
        <view class="summary-label">已处理</view>
      </view>
      <view class="summary-item">
        <view class="summary-value">{{ totalCount }}</view>
        <view class="summary-label">节点数</view>
      </view>
    </view>
    <view class="bar">
      <view class="bar-inner" :style="{ width: `${progressPercent}%` }" />
    </view>
    <view v-if="isLongFlow" class="long-flow-head">
      <view class="long-flow-text">共 {{ totalCount }} 个节点</view>
      <view class="expand-action" @tap="toggleExpanded">{{ expanded ? '收起' : '展开全部' }}</view>
    </view>
    <scroll-view class="step-scroll" scroll-x>
      <view class="step-list">
        <view
          v-for="(item, index) in orderedTasks"
          :key="`${item.id}-${index}`"
          class="step-item"
          :class="statusClass(item)"
        >
          <view class="step-top">
            <view class="step-dot">{{ index + 1 }}</view>
            <view v-if="index < orderedTasks.length - 1" class="step-line" />
          </view>
          <view class="step-title">{{ item.nodeName || '审批节点' }}</view>
          <view class="step-status">{{ statusText(item) }}</view>
          <view class="step-meta">{{ displayUser(item) }}</view>
          <view class="step-time">{{ displayTime(item) }}</view>
        </view>
      </view>
    </scroll-view>
    <view v-if="isLongFlow && expanded" class="full-list">
      <view
        v-for="(item, index) in orderedTasks"
        :key="`full-${item.id}-${index}`"
        class="full-item"
        :class="statusClass(item)"
      >
        <view class="full-marker">
          <view class="full-dot">{{ index + 1 }}</view>
          <view v-if="index < orderedTasks.length - 1" class="full-line" />
        </view>
        <view class="full-main">
          <view class="full-top">
            <view class="full-title">{{ item.nodeName || '审批节点' }}</view>
            <view class="full-status">{{ statusText(item) }}</view>
          </view>
          <view class="full-meta">{{ displayUser(item) }}</view>
          <view class="full-time">{{ displayTime(item) }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.progress-card {
  margin-top: 20rpx;
  padding: 32rpx;
  border-radius: 24rpx;
  background: #fff;
}
.progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}
.section-title {
  color: #17233d;
  font-size: 30rpx;
  font-weight: 700;
}
.percent {
  flex-shrink: 0;
  color: #1769e0;
  font-size: 28rpx;
  font-weight: 800;
}
.summary-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
  margin-top: 22rpx;
}
.summary-item {
  min-width: 0;
  padding: 18rpx 10rpx;
  border-radius: 18rpx;
  background: #f7f8fb;
  text-align: center;
}
.summary-value {
  color: #17233d;
  font-size: 32rpx;
  font-weight: 800;
}
.summary-label {
  margin-top: 6rpx;
  color: #667085;
  font-size: 22rpx;
}
.bar {
  height: 12rpx;
  margin-top: 22rpx;
  overflow: hidden;
  border-radius: 999rpx;
  background: #e8edf5;
}
.bar-inner {
  height: 100%;
  border-radius: inherit;
  background: #1769e0;
  transition: width 0.2s ease;
}
.long-flow-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-top: 22rpx;
}
.long-flow-text {
  color: #8a93a5;
  font-size: 23rpx;
}
.expand-action {
  flex-shrink: 0;
  color: #1769e0;
  font-size: 24rpx;
  font-weight: 700;
}
.step-scroll {
  width: 100%;
  margin-top: 26rpx;
  white-space: nowrap;
}
.step-list {
  display: inline-flex;
  min-width: 100%;
}
.step-item {
  position: relative;
  width: 230rpx;
  min-width: 230rpx;
  white-space: normal;
}
.step-top {
  display: flex;
  align-items: center;
  height: 40rpx;
}
.step-dot {
  position: relative;
  z-index: 1;
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  background: #d0d5dd;
  color: #fff;
  font-size: 22rpx;
  font-weight: 800;
  line-height: 40rpx;
  text-align: center;
}
.step-line {
  flex: 1;
  height: 4rpx;
  margin: 0 14rpx;
  border-radius: 999rpx;
  background: #e4e7ec;
}
.step-title {
  margin-top: 14rpx;
  overflow: hidden;
  color: #17233d;
  font-size: 26rpx;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.step-status {
  margin-top: 8rpx;
  font-size: 23rpx;
  font-weight: 700;
}
.step-meta,
.step-time {
  margin-top: 6rpx;
  overflow: hidden;
  color: #8a93a5;
  font-size: 22rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.step-item.done .step-dot,
.step-item.done .step-line {
  background: #1769e0;
}
.step-item.done .step-status {
  color: #1769e0;
}
.step-item.waiting .step-dot {
  background: #f59e0b;
}
.step-item.waiting .step-status {
  color: #b45309;
}
.step-item.danger .step-dot,
.step-item.danger .step-line {
  background: #e5484d;
}
.step-item.danger .step-status {
  color: #e5484d;
}
.full-list {
  margin-top: 26rpx;
  border-top: 1rpx solid #eef1f6;
}
.full-item {
  display: flex;
  gap: 18rpx;
  padding-top: 24rpx;
}
.full-marker {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 42rpx;
}
.full-dot {
  position: relative;
  z-index: 1;
  width: 42rpx;
  height: 42rpx;
  border-radius: 50%;
  background: #d0d5dd;
  color: #fff;
  font-size: 22rpx;
  font-weight: 800;
  line-height: 42rpx;
  text-align: center;
}
.full-line {
  flex: 1;
  width: 4rpx;
  min-height: 72rpx;
  margin-top: 8rpx;
  border-radius: 999rpx;
  background: #e4e7ec;
}
.full-main {
  flex: 1;
  min-width: 0;
  padding-bottom: 22rpx;
  border-bottom: 1rpx solid #eef1f6;
}
.full-item:last-child .full-main {
  border-bottom: 0;
}
.full-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}
.full-title {
  flex: 1;
  color: #17233d;
  font-size: 27rpx;
  font-weight: 700;
  line-height: 1.35;
}
.full-status {
  flex-shrink: 0;
  color: #1769e0;
  font-size: 23rpx;
  font-weight: 700;
}
.full-meta,
.full-time {
  margin-top: 8rpx;
  color: #8a93a5;
  font-size: 23rpx;
  line-height: 1.35;
}
.full-item.done .full-dot,
.full-item.done .full-line {
  background: #1769e0;
}
.full-item.done .full-status {
  color: #1769e0;
}
.full-item.waiting .full-dot {
  background: #f59e0b;
}
.full-item.waiting .full-status {
  color: #b45309;
}
.full-item.danger .full-dot,
.full-item.danger .full-line {
  background: #e5484d;
}
.full-item.danger .full-status {
  color: #e5484d;
}
</style>

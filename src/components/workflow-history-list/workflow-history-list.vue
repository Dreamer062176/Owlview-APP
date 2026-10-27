<script lang="ts" setup>
import type { FlowTaskVO } from '@/api/workflow/task';
import { useWorkflowHistoryAttachments } from '@/composables/useWorkflowHistoryAttachments';
import { attachmentDisplayName, isImageFile, previewOssFile, type OssFileVO } from '@/utils/oss-file';

const props = withDefaults(
  defineProps<{
    tasks: FlowTaskVO[];
    title?: string;
  }>(),
  {
    title: '流程记录'
  }
);

const { historyAttachments, loadHistoryAttachments } = useWorkflowHistoryAttachments();

function displayStatus(item: FlowTaskVO) {
  if (item.flowStatusName) {
    return item.flowStatusName;
  }
  const statusText: Record<string, string> = {
    cancel: '已撤销',
    draft: '草稿',
    pending: '待审批',
    pass: '已通过',
    auto_pass: '自动审批',
    take_back: '已拿回',
    copy: '抄送',
    finish: '已完成',
    invalid: '已作废',
    back: '已驳回',
    termination: '已终止'
  };
  return item.flowStatus ? statusText[item.flowStatus] || item.flowStatus : '已处理';
}

function displayUser(item: FlowTaskVO) {
  return item.approverName || item.approver || item.createByName || item.assigneeNames || '-';
}

function openHistoryAttachment(item: OssFileVO, list: OssFileVO[]) {
  previewOssFile(item, list);
}

watch(
  () => props.tasks,
  tasks => {
    if (tasks.length) {
      loadHistoryAttachments(tasks);
    }
  },
  { immediate: true }
);
</script>

<template>
  <view v-if="tasks.length" class="detail-card mt">
    <view class="section-title">{{ title }}</view>
    <view v-for="item in tasks" :key="item.id" class="timeline-item">
      <view class="timeline-dot" />
      <view class="timeline-main">
        <view class="timeline-top">
          <text class="timeline-title">{{ item.nodeName || '审批节点' }}</text>
          <text class="timeline-status">{{ displayStatus(item) }}</text>
        </view>
        <view class="timeline-meta">{{ displayUser(item) }}</view>
        <view class="timeline-meta">{{ item.updateTime || item.createTime || '-' }}</view>
        <view v-if="item.message" class="timeline-message">{{ item.message }}</view>
        <view v-if="historyAttachments(item).length" class="timeline-attachments">
          <view
            v-for="file in historyAttachments(item)"
            :key="file.ossId || file.url"
            class="history-attachment"
            @tap="openHistoryAttachment(file, historyAttachments(item))"
          >
            <view class="history-file-main">
              <view class="history-file-name">{{ attachmentDisplayName(file) }}</view>
              <view class="history-file-tip">{{ isImageFile(file) ? '点击预览' : '点击打开' }}</view>
            </view>
            <view class="history-file-action">{{ isImageFile(file) ? '预览' : '打开' }}</view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.section-title {
  margin-bottom: 18rpx;
  font-size: 30rpx;
  font-weight: 700;
}
.timeline-item {
  display: flex;
  gap: 18rpx;
  padding: 18rpx 0;
}
.timeline-item + .timeline-item {
  border-top: 1rpx solid #eef1f6;
}
.timeline-dot {
  width: 16rpx;
  height: 16rpx;
  margin-top: 14rpx;
  border-radius: 50%;
  background: #1769e0;
}
.timeline-main {
  flex: 1;
  min-width: 0;
}
.timeline-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}
.timeline-title {
  color: #17233d;
  font-size: 28rpx;
  font-weight: 700;
}
.timeline-status {
  flex-shrink: 0;
  color: #1769e0;
  font-size: 24rpx;
}
.timeline-meta {
  margin-top: 8rpx;
  color: #8a93a5;
  font-size: 24rpx;
}
.timeline-message {
  margin-top: 12rpx;
  padding: 16rpx;
  border-radius: 16rpx;
  background: #f7f8fb;
  color: #667085;
  font-size: 24rpx;
  line-height: 1.5;
}
.timeline-attachments {
  margin-top: 12rpx;
  overflow: hidden;
  border-radius: 16rpx;
  border: 1rpx solid #eef1f6;
}
.history-attachment {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx;
  background: #fbfcfe;
}
.history-attachment + .history-attachment {
  border-top: 1rpx solid #eef1f6;
}
.history-file-main {
  flex: 1;
  min-width: 0;
}
.history-file-name {
  overflow: hidden;
  color: #17233d;
  font-size: 24rpx;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.history-file-tip {
  margin-top: 6rpx;
  color: #98a2b3;
  font-size: 22rpx;
}
.history-file-action {
  flex-shrink: 0;
  color: #1769e0;
  font-size: 24rpx;
  font-weight: 700;
}
</style>

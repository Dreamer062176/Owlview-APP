<script lang="ts" setup>
import { listDefinitions } from '@/api/workflow/definition';
import { pageByTaskCopy, pageByTaskFinish, pageByTaskWait, type FlowTaskVO } from '@/api/workflow/task';
import { usePagingList } from '@/composables/usePagingList';
import { businessStatusText, LEGACY_LEAVE_FLOW_OPTIONS } from '@/constants/workflow';
import { hasPermi } from '@/utils/permission';
import { appendQuery } from '@/utils/url';
import { syncTaskTabbarBadge } from '@/utils/workflow-badge';

definePage({ style: { navigationBarTitleText: '任务', enablePullDownRefresh: true } });

type TaskTab = 'wait' | 'finish' | 'copy';

const activeTab = ref<TaskTab>('wait');
const filterOpen = ref(false);
const flowOptions = ref<Array<{ value: string; label: string }>>([
  ...LEGACY_LEAVE_FLOW_OPTIONS,
  { value: 'demo_leave1', label: '请假申请-普通' }
]);
const flowFilterOptions = computed(() => [{ value: '', label: '全部流程' }, ...flowOptions.value]);
const queryForm = reactive({
  flowName: '',
  flowCode: '',
  nodeName: ''
});
const tabs: Array<{ label: string; value: TaskTab }> = [
  { label: '待办', value: 'wait' },
  { label: '已办', value: 'finish' },
  { label: '抄送', value: 'copy' }
];

const hasFilter = computed(() => Boolean(queryForm.flowName || queryForm.flowCode || queryForm.nodeName));
const flowCodeText = computed(() =>
  queryForm.flowCode
    ? flowOptions.value.find(item => item.value === queryForm.flowCode)?.label || queryForm.flowCode
    : '全部流程'
);

const taskPager = usePagingList({
  pageSize: 10,
  buildQuery: (pageNum, pageSize) => ({
    pageNum,
    pageSize,
    flowName: queryForm.flowName || undefined,
    flowCode: queryForm.flowCode || undefined,
    nodeName: queryForm.nodeName || undefined
  }),
  fetchPage: query => {
    const apiMap = {
      wait: pageByTaskWait,
      finish: pageByTaskFinish,
      copy: pageByTaskCopy
    };
    return apiMap[activeTab.value](query);
  },
  afterLoad: data => {
    if (activeTab.value === 'wait') {
      syncTaskTabbarBadge(data.total || 0);
    }
  }
});
const tasks = taskPager.rows;
const loading = taskPager.loading;
const hasMore = taskPager.hasMore;

function loadTasks(reset = false) {
  return taskPager.load(reset);
}

function changeTab(value: string) {
  if (!tabs.some(item => item.value === value) || activeTab.value === value) {
    return;
  }
  activeTab.value = value as TaskTab;
  loadTasks(true);
}

function openTask(item: FlowTaskVO) {
  uni.navigateTo({
    url: appendQuery('/pages/task/detail', {
      id: item.id,
      readonly: activeTab.value !== 'wait' ? '1' : undefined,
      businessId: item.businessId,
      instanceId: item.instanceId,
      businessTitle: item.businessTitle,
      businessCode: item.businessCode,
      flowName: item.flowName,
      flowCode: item.flowCode,
      formCustom: item.formCustom,
      formPath: item.formPath,
      nodeName: item.nodeName,
      createByName: item.createByName || item.approverName,
      flowStatusName: businessStatusText(item.flowStatus, item.flowStatusName)
    })
  });
}

function loadMore() {
  taskPager.loadMore();
}

function searchTasks() {
  loadTasks(true);
}

function resetFilter() {
  Object.assign(queryForm, {
    flowName: '',
    flowCode: '',
    nodeName: ''
  });
  loadTasks(true);
}

function consumePendingTab() {
  const value = uni.getStorageSync('plus-app:task-tab') as TaskTab;
  if (!value || !tabs.some(item => item.value === value)) {
    return;
  }
  uni.removeStorageSync('plus-app:task-tab');
  activeTab.value = value;
}

function chooseFlowCode(event: any) {
  const option = flowFilterOptions.value[Number(event.detail.value)];
  if (!option) {
    return;
  }
  queryForm.flowCode = option.value;
  loadTasks(true);
}

onShow(async () => {
  consumePendingTab();
  if (hasPermi('workflow:definition:list')) {
    const definitions = await listDefinitions();
    flowOptions.value = (definitions.rows || []).map(item => ({ value: item.flowCode, label: item.flowName }));
  }
  loadTasks(true);
});
onReachBottom(loadMore);
onPullDownRefresh(async () => {
  await loadTasks(true);
  uni.stopPullDownRefresh();
});
</script>

<template>
  <view class="page">
    <view class="page-head">
      <view class="title">我的任务</view>
      <view class="desc">处理待办，追踪已办和抄送</view>
    </view>

    <view class="task-tabs-wrap">
      <app-segment-tabs :model-value="activeTab" :tabs="tabs" @change="changeTab" />
    </view>

    <view class="filter-card">
      <view class="filter-summary" @tap="filterOpen = !filterOpen">
        <view>
          <view class="filter-title">任务筛选</view>
          <view class="filter-desc">{{ hasFilter ? '已应用筛选条件' : '按流程、编码、节点查找' }}</view>
        </view>
        <view class="filter-toggle">{{ filterOpen ? '收起' : '展开' }}</view>
      </view>
      <view v-if="filterOpen" class="filter-body">
        <view class="field">
          <text>流程名称</text>
          <input v-model="queryForm.flowName" placeholder="请输入流程名称" />
        </view>
        <view class="field">
          <text>流程编码</text>
          <picker
            :range="flowFilterOptions"
            range-key="label"
            :value="flowFilterOptions.findIndex(item => item.value === queryForm.flowCode)"
            @change="chooseFlowCode"
          >
            <view class="picker-field">{{ flowCodeText }}</view>
          </picker>
        </view>
        <view class="field">
          <text>节点名称</text>
          <input v-model="queryForm.nodeName" placeholder="请输入节点名称" />
        </view>
        <view class="filter-actions">
          <button class="filter-btn ghost" @tap="resetFilter">重置</button>
          <button class="filter-btn primary" @tap="searchTasks">查询</button>
        </view>
      </view>
    </view>

    <app-empty v-if="!tasks.length && !loading" text="暂无任务" />
    <view v-for="item in tasks" :key="item.id" class="task-card" @tap="openTask(item)">
      <view class="task-top">
        <view class="task-title">{{ item.businessTitle || item.flowName || '流程任务' }}</view>
        <app-status-tag
          :text="businessStatusText(item.flowStatus, item.flowStatusName, activeTab === 'wait' ? '待处理' : '已记录')"
        />
      </view>
      <view class="task-meta">
        {{ item.nodeName || '当前节点' }} · {{ item.createByName || item.approverName || '申请人' }}
      </view>
      <view class="task-code">{{ item.businessCode || item.flowCode || '-' }}</view>
      <view v-if="activeTab !== 'wait' && item.message" class="task-message">意见：{{ item.message }}</view>
    </view>
    <app-list-footer :visible="Boolean(tasks.length)" :loading="loading" :has-more="hasMore" />
  </view>
</template>

<style lang="scss" scoped>
.page-head {
  margin-bottom: 24rpx;
}
.title {
  overflow: hidden;
  color: #17233d;
  font-size: 40rpx;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.desc {
  margin-top: 8rpx;
  color: #8a93a5;
  font-size: 26rpx;
}
.task-tabs-wrap {
  margin-bottom: 28rpx;
}
.filter-card {
  margin-bottom: 24rpx;
  padding: 26rpx;
}
.filter-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}
.filter-summary > view:first-child {
  min-width: 0;
}
.filter-title {
  color: #17233d;
  font-size: 28rpx;
  font-weight: 800;
}
.filter-desc {
  overflow: hidden;
  margin-top: 6rpx;
  color: #8a93a5;
  font-size: 23rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.filter-toggle {
  flex-shrink: 0;
  color: #1769e0;
  font-size: 24rpx;
  font-weight: 700;
}
.filter-body {
  margin-top: 20rpx;
}
.field {
  padding: 18rpx 0;
  border-top: 1rpx solid #eef1f6;
}
.field text {
  display: block;
  margin-bottom: 10rpx;
  color: #344054;
  font-size: 24rpx;
  font-weight: 700;
}
.field input {
  height: 68rpx;
  color: #17233d;
  font-size: 28rpx;
}
.picker-field {
  height: 68rpx;
  color: #17233d;
  font-size: 28rpx;
  line-height: 68rpx;
}
.filter-actions {
  display: flex;
  gap: 18rpx;
  margin-top: 14rpx;
}
.filter-btn {
  flex: 1;
  height: 76rpx;
  margin: 0;
  border-radius: 999rpx;
  font-size: 28rpx;
  line-height: 76rpx;
}
.filter-btn.ghost {
  background: #f2f4f7;
  color: #475467;
}
.filter-btn.primary {
  background: #1769e0;
  color: #fff;
}
.task-card {
  margin-bottom: 18rpx;
  padding: 30rpx;
  border-radius: 24rpx;
  background: #fff;
}
.task-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}
.task-title {
  display: -webkit-box;
  flex: 1;
  overflow: hidden;
  min-width: 0;
  color: #17233d;
  font-size: 30rpx;
  font-weight: 700;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}
.task-meta {
  overflow: hidden;
  margin-top: 14rpx;
  color: #667085;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.task-code {
  overflow: hidden;
  margin-top: 8rpx;
  color: #98a2b3;
  font-size: 22rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.task-message {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 12rpx;
  padding: 16rpx;
  border-radius: 16rpx;
  background: #f7f8fb;
  color: #667085;
  font-size: 24rpx;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow-wrap: anywhere;
}
</style>

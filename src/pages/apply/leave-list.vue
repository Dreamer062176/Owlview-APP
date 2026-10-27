<script lang="ts" setup>
import { listDefinitions } from '@/api/workflow/definition';
import { cancelProcessApply, pageByCurrent, type FlowInstanceVO } from '@/api/workflow/instance';
import { delLeave, listLeave, type LeaveVO } from '@/api/workflow/leave';
import { usePagingList } from '@/composables/usePagingList';
import { LEGACY_LEAVE_FLOW_OPTIONS } from '@/constants/workflow';
import { parseLocalDate } from '@/utils/date';
import { hasPermi } from '@/utils/permission';
import { confirmAction, toast } from '@/utils/ui';
import { appendQuery } from '@/utils/url';

definePage({ style: { navigationBarTitleText: '请假申请', enablePullDownRefresh: true } });

type LeaveTab = 'form' | 'process';

const activeTab = ref<LeaveTab>('form');
const processRecords = ref<FlowInstanceVO[]>([]);
const loading = ref(false);
const operatingId = ref<string | number>('');

const pageSize = 8;
const recordPageSize = 20;
const processTotal = ref(0);
const leaveFilter = reactive({
  startLeaveDays: '',
  endLeaveDays: ''
});
const processFilter = reactive({
  flowStatus: ''
});

const statusText: Record<string, string> = {
  cancel: '已撤销',
  draft: '草稿',
  waiting: '待审核',
  finish: '已完成',
  invalid: '已作废',
  back: '已退回',
  termination: '已终止',
  restart: '重启'
};

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'draft', label: '草稿' },
  { value: 'waiting', label: '待审核' },
  { value: 'finish', label: '已完成' },
  { value: 'cancel', label: '已撤销' },
  { value: 'back', label: '已退回' },
  { value: 'invalid', label: '已作废' },
  { value: 'termination', label: '已终止' },
  { value: 'restart', label: '重启' }
];
const leaveTypeOptions = [
  { value: '1', label: '事假' },
  { value: '2', label: '调休' },
  { value: '3', label: '病假' },
  { value: '4', label: '婚假' }
];
const leaveTabs: Array<{ label: string; value: LeaveTab }> = [
  { label: '申请单', value: 'form' },
  { label: '流程记录', value: 'process' }
];

const currentStatusLabel = computed(
  () => statusOptions.find(item => item.value === processFilter.flowStatus)?.label || '全部状态'
);
const canListLeaves = computed(() => hasPermi('workflow:leave:list'));
const canAddLeave = computed(() => hasPermi('workflow:leave:add'));
const canEditLeave = computed(() => hasPermi('workflow:leave:edit'));
const canQueryLeave = computed(() => hasPermi('workflow:leave:query'));
const canRemoveLeave = computed(() => hasPermi('workflow:leave:remove'));
const canListInstances = computed(() => hasPermi('workflow:instance:currentList'));
const canQueryInstance = computed(() => hasPermi('workflow:instance:query'));
const canCancelInstance = computed(() => hasPermi('workflow:instance:cancel'));
const leavePager = usePagingList<LeaveVO, ReturnType<typeof buildLeaveQuery>>({
  pageSize,
  buildQuery: buildLeaveQuery,
  fetchPage: listLeave
});
const leaves = leavePager.rows;
const leaveTotal = leavePager.total;
const loadingMore = leavePager.loading;
const leaveHasMore = leavePager.hasMore;

function displayStatus(value?: string) {
  return value ? statusText[value] || value : '-';
}

function displayLeaveType(value?: string | number) {
  return leaveTypeOptions.find(item => item.value === String(value))?.label || '-';
}

function buildLeaveQuery(pageNum: number, currentPageSize = pageSize) {
  const startLeaveDays = Number(leaveFilter.startLeaveDays);
  const endLeaveDays = Number(leaveFilter.endLeaveDays);
  return {
    pageNum,
    pageSize: currentPageSize,
    startLeaveDays: Number.isFinite(startLeaveDays) && leaveFilter.startLeaveDays !== '' ? startLeaveDays : undefined,
    endLeaveDays: Number.isFinite(endLeaveDays) && leaveFilter.endLeaveDays !== '' ? endLeaveDays : undefined
  };
}

function buildProcessQuery(flowCode: string) {
  return {
    pageNum: 1,
    pageSize: recordPageSize,
    flowCode,
    flowStatus: processFilter.flowStatus || undefined
  };
}

function getTimeValue(value?: string) {
  return parseLocalDate(value)?.getTime() || 0;
}

function sortProcessRecords(list: FlowInstanceVO[]) {
  const sorted: FlowInstanceVO[] = [];
  for (const item of list) {
    const itemTime = getTimeValue(item.createTime);
    const index = sorted.findIndex(current => itemTime > getTimeValue(current.createTime));
    if (index >= 0) {
      sorted.splice(index, 0, item);
    } else {
      sorted.push(item);
    }
  }
  return sorted;
}

async function loadLeaves(reset = false) {
  if (!canListLeaves.value) {
    leavePager.reset();
    return;
  }
  await leavePager.load(reset);
}

async function loadProcessRecords() {
  if (!canListInstances.value) {
    processRecords.value = [];
    processTotal.value = 0;
    return;
  }
  const flowCodes = new Set(LEGACY_LEAVE_FLOW_OPTIONS.map(item => item.value as string));
  flowCodes.add('demo_leave1');
  if (hasPermi('workflow:definition:list')) {
    const definitions = await listDefinitions();
    for (const item of definitions.rows || []) {
      if (
        item.formPath?.toLowerCase().includes('leave') ||
        item.flowCode.toLowerCase().includes('leave') ||
        item.flowName.includes('请假')
      ) {
        flowCodes.add(item.flowCode);
      }
    }
  }
  const codes = [...flowCodes];
  const results = await Promise.allSettled(codes.map(flowCode => pageByCurrent(buildProcessQuery(flowCode))));
  const rows: FlowInstanceVO[] = [];
  const seenIds = new Set<string>();
  for (const [index, result] of results.entries()) {
    if (result.status !== 'fulfilled') {
      continue;
    }
    for (const item of result.value.rows || []) {
      if (
        item.flowCode !== codes[index] ||
        (processFilter.flowStatus && item.flowStatus !== processFilter.flowStatus)
      ) {
        continue;
      }
      const id = String(item.id);
      if (!seenIds.has(id)) {
        seenIds.add(id);
        rows.push(item);
      }
    }
  }
  processTotal.value = rows.length;
  processRecords.value = sortProcessRecords(rows);
}

async function loadData(reset = true) {
  loading.value = true;
  try {
    if (activeTab.value === 'process') {
      await loadProcessRecords();
    } else {
      await loadLeaves(reset);
    }
  } finally {
    loading.value = false;
  }
}

async function loadMore() {
  if (activeTab.value !== 'form' || loading.value || loadingMore.value || !leaveHasMore.value) {
    return;
  }
  await loadLeaves(false);
}

function changeTab(tab: string) {
  if (!leaveTabs.some(item => item.value === tab) || activeTab.value === tab) {
    return;
  }
  activeTab.value = tab as LeaveTab;
  loadData(true);
}

function chooseStatus(event: any) {
  const option = statusOptions[Number(event.detail.value)];
  if (!option) {
    return;
  }
  processFilter.flowStatus = option.value;
  loadData(true);
}

function applyFilter() {
  loadData(true);
}

function resetFilter() {
  if (activeTab.value === 'process') {
    processFilter.flowStatus = '';
  } else {
    leaveFilter.startLeaveDays = '';
    leaveFilter.endLeaveDays = '';
  }
  loadData(true);
}

function consumePendingTab() {
  const value = uni.getStorageSync('plus-app:leave-tab') as LeaveTab;
  if (!value || !leaveTabs.some(item => item.value === value)) {
    return;
  }
  uni.removeStorageSync('plus-app:leave-tab');
  activeTab.value = value;
}

function openLeaveForm(id?: string | number) {
  if (id && !canQueryLeave.value) {
    toast('暂无查看权限');
    return;
  }
  if (!id && !canAddLeave.value) {
    toast('暂无新增权限');
    return;
  }
  uni.navigateTo({ url: id ? appendQuery('/pages/apply/leave-form', { id }) : '/pages/apply/leave-form' });
}

function openProcess(item: FlowInstanceVO) {
  if ((!item.businessId && !item.id) || !canQueryInstance.value) {
    if (!canQueryInstance.value) {
      toast('暂无查看权限');
    }
    return;
  }
  uni.navigateTo({
    url: appendQuery('/pages/apply/process-detail', {
      businessId: item.businessId,
      instanceId: item.id,
      flowName: item.flowName,
      flowCode: item.flowCode,
      flowStatus: item.flowStatus,
      businessTitle: item.businessTitle,
      businessCode: item.businessCode,
      formCustom: item.formCustom,
      formPath: item.formPath
    })
  });
}

async function cancelApply(item: FlowInstanceVO) {
  if (!item.businessId || item.flowStatus !== 'waiting' || !canCancelInstance.value) {
    return;
  }
  const confirmed = await confirmAction('确认撤销', '撤销后当前审批流程会结束，确认继续？');
  if (!confirmed) {
    return;
  }
  operatingId.value = item.id;
  try {
    await cancelProcessApply({ businessId: item.businessId, message: '申请人撤销流程！' });
    toast('撤销成功', 'success');
    await loadProcessRecords();
  } finally {
    operatingId.value = '';
  }
}

async function deleteLeave(item: LeaveVO) {
  if (!item.id || !canRemoveLeave.value) {
    return;
  }
  const confirmed = await confirmAction('确认删除', `确认删除请假单“${item.applyCode || item.id}”？`);
  if (!confirmed) {
    return;
  }
  operatingId.value = item.id;
  try {
    await delLeave(item.id);
    toast('删除成功', 'success');
    await loadLeaves(true);
  } finally {
    operatingId.value = '';
  }
}

onShow(() => {
  consumePendingTab();
  loadData(true);
});
onPullDownRefresh(async () => {
  await loadData(true);
  uni.stopPullDownRefresh();
});
onReachBottom(loadMore);
</script>

<template>
  <view class="page">
    <view class="head-card">
      <view>
        <view class="title">请假申请</view>
        <view class="desc">查看请假单，新增或维护申请记录</view>
      </view>
      <button v-if="canAddLeave" class="primary" @tap="openLeaveForm()">新增</button>
    </view>

    <view class="leave-tabs-wrap">
      <app-segment-tabs variant="block" :model-value="activeTab" :tabs="leaveTabs" @change="changeTab" />
    </view>

    <template v-if="activeTab === 'form'">
      <view class="filter-card">
        <view class="filter-title">筛选</view>
        <view class="filter-label">请假天数</view>
        <view class="filters">
          <input
            v-model="leaveFilter.startLeaveDays"
            class="input"
            type="number"
            placeholder="请输入请假天数"
            @confirm="applyFilter"
          />
          <view class="range-separator">至</view>
          <input
            v-model="leaveFilter.endLeaveDays"
            class="input"
            type="number"
            placeholder="请输入请假天数"
            @confirm="applyFilter"
          />
        </view>
        <view class="filter-actions">
          <button class="filter-btn ghost" @tap="resetFilter">重置</button>
          <button class="filter-btn solid" @tap="applyFilter">筛选</button>
        </view>
      </view>
      <template v-if="canListLeaves">
        <app-section-title title="请假列表" :extra="`${leaves.length}/${leaveTotal}`" />
        <app-empty v-if="!leaves.length && !loading" text="暂无申请记录" />
        <view v-for="item in leaves" :key="item.id" class="leave-card" @tap="openLeaveForm(item.id)">
          <view class="leave-top">
            <view class="leave-title">{{ displayLeaveType(item.leaveType) }}</view>
            <app-status-tag :text="displayStatus(item.status)" />
          </view>
          <view class="leave-code">{{ item.applyCode || item.id || '-' }}</view>
          <view class="leave-meta">{{ item.startDate || '-' }} 至 {{ item.endDate || '-' }}</view>
          <view class="leave-meta">{{ item.leaveDays || 0 }} 天 · {{ item.remark || '-' }}</view>
          <view v-if="canEditLeave || canRemoveLeave" class="card-actions">
            <button v-if="canEditLeave" class="mini secondary" @tap.stop="openLeaveForm(item.id)">编辑</button>
            <button
              v-if="canRemoveLeave"
              class="mini danger"
              :loading="operatingId === item.id"
              @tap.stop="deleteLeave(item)"
            >
              删除
            </button>
          </view>
        </view>
        <app-list-footer :visible="Boolean(leaves.length)" :loading="loadingMore" :has-more="leaveHasMore" />
      </template>
      <app-empty v-else text="暂无请假申请访问权限" />
    </template>

    <template v-else>
      <view class="filter-card">
        <view class="filter-title">筛选</view>
        <view class="filters single">
          <picker
            :range="statusOptions"
            range-key="label"
            :value="statusOptions.findIndex(item => item.value === processFilter.flowStatus)"
            @change="chooseStatus"
          >
            <view class="select">{{ currentStatusLabel }}</view>
          </picker>
        </view>
        <view class="filter-actions">
          <button class="filter-btn ghost" @tap="resetFilter">重置</button>
          <button class="filter-btn solid" @tap="applyFilter">筛选</button>
        </view>
      </view>
      <template v-if="canListInstances">
        <app-section-title title="流程记录" :extra="`${processRecords.length}/${processTotal}`" />
        <app-empty v-if="!processRecords.length && !loading" text="暂无流程记录" />
        <view v-for="item in processRecords" :key="item.id" class="leave-card" @tap="openProcess(item)">
          <view class="leave-top">
            <view class="leave-title">{{ item.businessTitle || item.flowName || '请假流程' }}</view>
            <app-status-tag :text="item.flowStatusName || displayStatus(item.flowStatus)" />
          </view>
          <view class="leave-meta">{{ item.businessCode || item.flowCode || '-' }}</view>
          <view class="leave-meta">{{ item.createTime || '-' }}</view>
          <view v-if="item.flowStatus === 'waiting' && canCancelInstance" class="card-actions">
            <button class="mini danger" :loading="operatingId === item.id" @tap.stop="cancelApply(item)">撤销</button>
          </view>
        </view>
        <view v-if="processRecords.length < processTotal" class="load-tip">
          当前显示最近 {{ processRecords.length }} 条
        </view>
      </template>
      <app-empty v-else text="暂无流程记录访问权限" />
    </template>
  </view>
</template>

<style lang="scss" scoped>
.head-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  padding: 34rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, #1769e0, #26a69a);
  color: #fff;
}
.head-card > view:first-child {
  min-width: 0;
}
.title {
  overflow: hidden;
  font-size: 40rpx;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.desc {
  margin-top: 10rpx;
  color: rgba(255, 255, 255, 0.82);
  font-size: 24rpx;
  line-height: 1.45;
}
.primary {
  width: 136rpx;
  height: 68rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #fff;
  color: #1769e0;
  font-size: 28rpx;
  font-weight: 700;
  line-height: 68rpx;
}
.leave-tabs-wrap {
  margin: 28rpx 0;
}
.filter-card {
  padding: 22rpx;
}
.filter-title {
  color: #17233d;
  font-size: 28rpx;
  font-weight: 800;
}
.filter-label {
  margin-top: 18rpx;
  color: #475467;
  font-size: 24rpx;
  font-weight: 700;
}
.filters {
  display: grid;
  grid-template-columns: 1fr 44rpx 1fr;
  align-items: center;
  gap: 14rpx;
  margin-top: 12rpx;
}
.filters.single {
  grid-template-columns: 1fr;
}
.range-separator {
  color: #667085;
  font-size: 24rpx;
  text-align: center;
}
.input,
.select {
  min-width: 0;
  height: 72rpx;
  box-sizing: border-box;
  padding: 0 20rpx;
  border-radius: 16rpx;
  background: #f7f8fb;
  color: #17233d;
  font-size: 26rpx;
  line-height: 72rpx;
}
.select {
  color: #475467;
}
.filter-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 14rpx;
  margin-top: 18rpx;
}
.filter-btn {
  width: 136rpx;
  height: 60rpx;
  margin: 0;
  border-radius: 999rpx;
  font-size: 24rpx;
  line-height: 60rpx;
}
.filter-btn.ghost {
  background: #f4f6fa;
  color: #475467;
}
.filter-btn.solid {
  background: #1769e0;
  color: #fff;
}
.leave-card {
  margin-bottom: 18rpx;
  padding: 30rpx;
  border-radius: 24rpx;
  background: #fff;
}
.leave-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}
.leave-title {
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
.leave-code {
  overflow: hidden;
  margin-top: 8rpx;
  color: #98a2b3;
  font-size: 22rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.leave-meta {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 10rpx;
  color: #667085;
  font-size: 24rpx;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}
</style>

<script lang="ts" setup>
import { pageByCurrent } from '@/api/workflow/instance';
import { pageByTaskCopy, pageByTaskWait, type FlowTaskVO } from '@/api/workflow/task';
import { useUserStore } from '@/store';
import { countUnreadMessages, getMessageBox, syncMessageTabbarBadge } from '@/utils/message-center';
import { hasAnyPermi, hasPermi } from '@/utils/permission';
import { toast } from '@/utils/ui';
import { appendQuery } from '@/utils/url';
import { syncTaskTabbarBadge } from '@/utils/workflow-badge';
import { getAvailableWorkflowFormConfigs } from '@/utils/workflow-form';

defineOptions({ name: 'Home' });
definePage({
  type: 'home',
  style: {
    navigationBarTitleText: '首页',
    enablePullDownRefresh: true
  }
});

const userStore = useUserStore();
const recentTasks = ref<FlowTaskVO[]>([]);
const messageUnreadCount = ref(0);
const dashboardLoading = ref(false);
const dashboardError = ref('');
const avatarUrl = computed(() => String(userStore.userInfo.avatarUrl || '/static/images/default-avatar.png'));
const stats = reactive([
  { label: '我的待办', value: 0, tone: 'blue', loading: false, failed: false },
  { label: '我发起的', value: 0, tone: 'green', loading: false, failed: false },
  { label: '抄送我的', value: 0, tone: 'orange', loading: false, failed: false }
]);

const canViewCurrent = computed(() => hasPermi('workflow:instance:currentList'));
const canOpenWorkflowForms = computed(() =>
  getAvailableWorkflowFormConfigs().some(item => {
    const permissions = [item.permissions?.list, item.permissions?.add].filter(Boolean) as string[];
    return !permissions.length || hasAnyPermi(permissions);
  })
);
const canOpenApply = computed(() => hasPermi('workflow:instance:currentList') || canOpenWorkflowForms.value);
const visibleStats = computed(() => stats.filter(item => item.label !== '我发起的' || canViewCurrent.value));
const shortcuts = computed(
  () =>
    [
      { title: '待办审批', desc: '处理当前流程任务', url: '/pages/task/index' },
      canOpenApply.value ? { title: '发起申请', desc: '提交或查看业务流程', url: '/pages/apply/index' } : null
    ].filter(Boolean) as Array<{ title: string; desc: string; url: string }>
);

function go(url: string) {
  if (url === '/pages/apply/index' && !canOpenApply.value) {
    toast('暂无申请权限');
    return;
  }
  uni.switchTab({ url });
}

function openTask(item: FlowTaskVO) {
  uni.navigateTo({ url: appendQuery('/pages/task/detail', { id: item.id }) });
}

function displayStatValue(item: { value: number; loading: boolean; failed: boolean }) {
  if (item.loading) {
    return '...';
  }
  if (item.failed) {
    return '--';
  }
  return item.value > 999 ? '999+' : String(item.value);
}

async function loadDashboard() {
  dashboardLoading.value = true;
  dashboardError.value = '';
  for (const item of stats) {
    item.loading = true;
    item.failed = false;
  }
  if (!canViewCurrent.value) {
    stats[1].loading = false;
    stats[1].failed = false;
    stats[1].value = 0;
  }

  const requests = [
    pageByTaskWait({ pageNum: 1, pageSize: 3 }),
    pageByTaskCopy({ pageNum: 1, pageSize: 1 }),
    canViewCurrent.value ? pageByCurrent({ pageNum: 1, pageSize: 1 }) : Promise.resolve(null),
    getMessageBox()
  ] as const;
  const [waitRes, copyRes, currentRes, messageRes] = await Promise.allSettled(requests);
  if (waitRes.status === 'fulfilled') {
    stats[0].value = waitRes.value.total || 0;
    syncTaskTabbarBadge(stats[0].value);
    recentTasks.value = waitRes.value.rows || [];
  } else {
    stats[0].value = 0;
    stats[0].failed = true;
    recentTasks.value = [];
    syncTaskTabbarBadge(0);
  }
  if (copyRes.status === 'fulfilled') {
    stats[2].value = copyRes.value.total || 0;
  } else {
    stats[2].value = 0;
    stats[2].failed = true;
  }
  if (currentRes.status === 'fulfilled' && currentRes.value) {
    stats[1].value = currentRes.value.total || 0;
  } else if (canViewCurrent.value) {
    stats[1].value = 0;
    stats[1].failed = true;
  }
  if (messageRes.status === 'fulfilled') {
    messageUnreadCount.value = countUnreadMessages(userStore.userInfo.userId, messageRes.value);
    syncMessageTabbarBadge(messageUnreadCount.value);
  } else {
    messageUnreadCount.value = 0;
    syncMessageTabbarBadge(0);
  }
  for (const item of stats) {
    item.loading = false;
  }
  const failedCount = stats.filter(item => item.failed).length + (messageRes.status === 'rejected' ? 1 : 0);
  dashboardError.value = failedCount ? '部分统计加载失败，下拉刷新可重试' : '';
  dashboardLoading.value = false;
}

onShow(loadDashboard);
onPullDownRefresh(async () => {
  await loadDashboard();
  uni.stopPullDownRefresh();
});
</script>

<template>
  <view class="page home-page">
    <view class="hero">
      <view>
        <view class="hello">{{ userStore.userInfo.nickName || userStore.userInfo.userName || '欢迎回来' }}</view>
        <view class="sub">今天的流程和待办都在这里</view>
      </view>
      <image class="avatar" :src="avatarUrl" />
    </view>

    <view class="stats-grid">
      <view v-for="item in visibleStats" :key="item.label" class="stat-card" :class="`tone-${item.tone}`">
        <view class="stat-value" :class="{ muted: item.failed }">{{ displayStatValue(item) }}</view>
        <view class="stat-label">{{ item.label }}</view>
      </view>
    </view>
    <view v-if="dashboardLoading || dashboardError" class="dashboard-state" :class="{ error: dashboardError }">
      {{ dashboardError || '统计加载中...' }}
    </view>

    <app-section-title title="快捷入口" />
    <view class="shortcut-list">
      <view v-for="item in shortcuts" :key="item.title" class="shortcut-card" @tap="go(item.url)">
        <view>
          <view class="shortcut-title">{{ item.title }}</view>
          <view class="shortcut-desc">{{ item.desc }}</view>
        </view>
        <view class="arrow">›</view>
      </view>
    </view>

    <app-section-title title="最近待办" />
    <view v-if="!recentTasks.length" class="home-empty">
      <app-empty text="暂无待办任务" />
    </view>
    <view v-for="item in recentTasks" :key="item.id" class="task-card" @tap="openTask(item)">
      <view class="task-title">{{ item.businessTitle || item.flowName || '流程任务' }}</view>
      <view class="task-meta">{{ item.nodeName || '-' }} · {{ item.createByName || '-' }}</view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 40rpx 34rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, #1769e0, #26a69a);
  color: #fff;
}
.hero > view {
  min-width: 0;
}
.hello {
  overflow: hidden;
  font-size: 42rpx;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sub {
  margin-top: 12rpx;
  color: rgba(255, 255, 255, 0.82);
  font-size: 26rpx;
}
.avatar {
  flex-shrink: 0;
  width: 92rpx;
  height: 92rpx;
  border: 4rpx solid rgba(255, 255, 255, 0.55);
  border-radius: 50%;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18rpx;
  margin-top: 24rpx;
}
.stat-card {
  min-width: 0;
  padding: 28rpx 16rpx;
  border-radius: 24rpx;
  background: #fff;
  text-align: center;
  box-shadow: 0 12rpx 32rpx rgba(23, 35, 61, 0.06);
}
.stat-value {
  color: #17233d;
  font-size: 40rpx;
  font-weight: 800;
  line-height: 1.1;
}
.stat-value.muted {
  color: #98a2b3;
}
.stat-label {
  margin-top: 8rpx;
  color: #667085;
  font-size: 24rpx;
}
.dashboard-state {
  margin-top: 16rpx;
  color: #98a2b3;
  font-size: 24rpx;
  text-align: center;
}
.dashboard-state.error {
  color: #e5484d;
}
.shortcut-list {
  display: grid;
  gap: 18rpx;
}
.shortcut-card,
.task-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 30rpx;
  border-radius: 24rpx;
  background: #fff;
}
.shortcut-card > view:first-child {
  min-width: 0;
}
.shortcut-title,
.task-title {
  overflow: hidden;
  color: #17233d;
  font-size: 30rpx;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.shortcut-desc,
.task-meta {
  margin-top: 8rpx;
  color: #8a93a5;
  font-size: 24rpx;
}
.arrow {
  flex-shrink: 0;
  color: #98a2b3;
  font-size: 48rpx;
}
.home-empty {
  padding-top: 44rpx;
}
.task-card {
  display: block;
  margin-bottom: 18rpx;
}
</style>

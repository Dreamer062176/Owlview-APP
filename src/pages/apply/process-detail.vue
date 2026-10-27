<script lang="ts" setup>
import { cancelProcessApply, flowHisTaskList, getInstanceInfo, type FlowInstanceVO } from '@/api/workflow/instance';
import { getLeave, type LeaveVO } from '@/api/workflow/leave';
import { urgeTask, type FlowTaskVO } from '@/api/workflow/task';
import WorkflowProgress from '@/components/workflow-progress/workflow-progress.vue';
import { LEAVE_TYPE_TEXT } from '@/constants/workflow';
import { hasPermi } from '@/utils/permission';
import { confirmAction, successToast, toast } from '@/utils/ui';
import { safeDecodeURIComponent } from '@/utils/url';
import { isLeaveWorkflowForm, resolveWorkflowFormConfig } from '@/utils/workflow-form';

definePage({ style: { navigationBarTitleText: '申请详情' } });

const businessId = ref<string | number>('');
const instanceId = ref<string | number>('');
const routeFormCustom = ref('');
const routeFormPath = ref('');
const instance = ref<FlowInstanceVO | null>(null);
const leave = ref<LeaveVO | null>(null);
const historyTasks = ref<FlowTaskVO[]>([]);
const loading = ref(false);
const cancelling = ref(false);
const urging = ref(false);
const urgeVisible = ref(false);
const urgeMessage = ref('');
const urgeMessageTypes = ref<string[]>(['1']);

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

const canCancel = computed(() =>
  Boolean(businessId.value && instance.value?.flowStatus === 'waiting' && hasPermi('workflow:instance:cancel'))
);
const runningTaskIds = computed(() =>
  historyTasks.value
    .filter(item => item.flowStatus === 'pending')
    .map(item => item.id)
    .filter(Boolean)
);
const canUrge = computed(
  () => instance.value?.flowStatus === 'waiting' && runningTaskIds.value.length > 0 && hasPermi('workflow:task:edit')
);
const businessFormConfig = computed(() => resolveWorkflowFormConfig(instance.value?.formPath));
const canQueryBusinessForm = computed(() => {
  const permission = businessFormConfig.value?.permissions?.query;
  return Boolean(businessFormConfig.value && (!permission || hasPermi(permission)));
});
const hasActions = computed(() => canUrge.value || canCancel.value);
const showInlineLeave = computed(() => Boolean(leave.value));
const showUnsupportedBusinessForm = computed(() => Boolean(businessId.value && instance.value?.formPath && !businessFormConfig.value));
const showNoBusinessFormPermission = computed(() =>
  Boolean(businessId.value && instance.value?.formPath && businessFormConfig.value && !canQueryBusinessForm.value)
);
const isLeaveFlow = computed(() => {
  if (isLeaveWorkflowForm(instance.value?.formPath)) {
    return true;
  }
  if (instance.value?.formPath) {
    return false;
  }
  const flowCode = String(instance.value?.flowCode || '').toLowerCase();
  const flowName = String(instance.value?.flowName || '');
  return flowCode.includes('leave') || flowName.includes('请假');
});

function displayStatus(value?: string) {
  return value ? statusText[value] || value : '-';
}

async function loadDetail() {
  if (!businessId.value && !instanceId.value) {
    return;
  }
  loading.value = true;
  try {
    const [instanceRes, historyRes] = await Promise.allSettled([
      businessId.value ? getInstanceInfo(businessId.value) : Promise.resolve(null),
      flowHisTaskList({ businessId: businessId.value || undefined, instanceId: instanceId.value || undefined })
    ]);
    if (instanceRes.status === 'fulfilled' && instanceRes.value) {
      instance.value = instanceRes.value;
      if (routeFormPath.value && !instance.value.formPath) {
        instance.value.formPath = routeFormPath.value;
      }
      if (routeFormCustom.value && !instance.value.formCustom) {
        instance.value.formCustom = routeFormCustom.value;
      }
    }
    if (historyRes.status === 'fulfilled') {
      historyTasks.value = historyRes.value.list || [];
    }
    if (businessId.value && instance.value && canQueryBusinessForm.value && isLeaveFlow.value) {
      leave.value = await getLeave(businessId.value);
    }
  } finally {
    loading.value = false;
  }
}

async function cancelApply() {
  if (!businessId.value || !canCancel.value) {
    return;
  }
  const confirmed = await confirmAction('确认撤销', '撤销后当前审批流程会结束，确认继续？');
  if (!confirmed) {
    return;
  }
  cancelling.value = true;
  try {
    await cancelProcessApply({ businessId: businessId.value, message: '申请人撤销流程！' });
    successToast('撤销成功');
    await loadDetail();
  } finally {
    cancelling.value = false;
  }
}

function openUrge() {
  if (!canUrge.value) {
    toast('暂无待处理节点');
    return;
  }
  urgeMessage.value = `请及时处理“${instance.value?.businessTitle || instance.value?.flowName || '流程申请'}”`;
  urgeMessageTypes.value = ['1'];
  urgeVisible.value = true;
}

function closeUrge() {
  if (!urging.value) {
    urgeVisible.value = false;
  }
}

function toggleUrgeMessageType(type: string) {
  if (type === '1') {
    return;
  }
  if (urgeMessageTypes.value.includes(type)) {
    urgeMessageTypes.value = urgeMessageTypes.value.filter(item => item !== type);
  } else {
    urgeMessageTypes.value = [...urgeMessageTypes.value, type];
  }
}

async function submitUrge() {
  const message = urgeMessage.value.trim();
  if (!message) {
    toast('请输入催办内容');
    return;
  }
  if (!runningTaskIds.value.length) {
    toast('暂无待处理节点');
    return;
  }
  const confirmed = await confirmAction('确认催办', '确认向当前审批人发送催办消息？');
  if (!confirmed) {
    return;
  }
  urging.value = true;
  try {
    await urgeTask({
      taskIdList: runningTaskIds.value,
      messageType: urgeMessageTypes.value,
      message
    });
    successToast('催办成功');
    urgeVisible.value = false;
  } finally {
    urging.value = false;
  }
}

onLoad(query => {
  businessId.value = query?.businessId || query?.id || '';
  instanceId.value = query?.instanceId || '';
  if (!businessId.value && instanceId.value) {
    instance.value = {
      id: instanceId.value,
      flowName: safeDecodeURIComponent(query?.flowName),
      flowCode: safeDecodeURIComponent(query?.flowCode),
      flowStatus: safeDecodeURIComponent(query?.flowStatus),
      businessTitle: safeDecodeURIComponent(query?.businessTitle),
      businessCode: safeDecodeURIComponent(query?.businessCode)
    };
  }
  routeFormCustom.value = safeDecodeURIComponent(query?.formCustom);
  routeFormPath.value = safeDecodeURIComponent(query?.formPath);
  loadDetail();
});
</script>

<template>
  <view class="page">
    <view v-if="instance" class="detail-card">
      <view class="detail-title">{{ instance.businessTitle || instance.flowName || '流程申请' }}</view>
      <view class="row">
        <text>业务编码</text>
        <text>{{ instance.businessCode || instance.flowCode || '-' }}</text>
      </view>
      <view class="row">
        <text>流程名称</text>
        <text>{{ instance.flowName || '-' }}</text>
      </view>
      <view class="row">
        <text>当前状态</text>
        <text>{{ instance.flowStatusName || displayStatus(instance.flowStatus) }}</text>
      </view>
      <view class="row">
        <text>发起时间</text>
        <text>{{ instance.createTime || '-' }}</text>
      </view>
    </view>
    <view v-else-if="!loading" class="empty">流程不存在或无权查看</view>

    <WorkflowProgress :tasks="historyTasks" />

    <view v-if="showInlineLeave && leave" class="detail-card mt">
      <view class="section-title">请假单</view>
      <view class="row">
        <text>申请编号</text>
        <text>{{ leave.applyCode || '-' }}</text>
      </view>
      <view class="row">
        <text>请假类型</text>
        <text>{{ LEAVE_TYPE_TEXT[leave.leaveType || ''] || leave.leaveType || '-' }}</text>
      </view>
      <view class="row">
        <text>开始时间</text>
        <text>{{ leave.startDate || '-' }}</text>
      </view>
      <view class="row">
        <text>结束时间</text>
        <text>{{ leave.endDate || '-' }}</text>
      </view>
      <view class="row">
        <text>请假天数</text>
        <text>{{ leave.leaveDays || 0 }} 天</text>
      </view>
      <view class="remark">
        <text>请假事由</text>
        <view>{{ leave.remark || '-' }}</view>
      </view>
    </view>
    <view v-else-if="showNoBusinessFormPermission" class="detail-card mt">
      <view class="section-title">业务表单</view>
      <view class="empty inline">暂无业务表单查看权限</view>
    </view>
    <view v-else-if="showUnsupportedBusinessForm" class="detail-card mt">
      <view class="section-title">业务表单</view>
      <view class="empty inline">该业务表单暂未适配移动端</view>
    </view>

    <workflow-history-list :tasks="historyTasks" />

    <view v-if="instance && hasActions" class="actions">
      <button v-if="canUrge" class="primary" :disabled="urging" :loading="urging" @tap="openUrge">催办</button>
      <button v-if="canCancel" class="danger" :disabled="cancelling" :loading="cancelling" @tap="cancelApply">
        撤销申请
      </button>
    </view>

    <view v-if="urgeVisible" class="mask" @tap="closeUrge">
      <view class="urge-panel" @tap.stop>
        <view class="panel-head">
          <text>催办</text>
          <button class="panel-close" @tap="closeUrge">x</button>
        </view>
        <view class="type-row">
          <button class="type-pill active" disabled>站内信</button>
          <button
            class="type-pill"
            :class="{ active: urgeMessageTypes.includes('2') }"
            @tap="toggleUrgeMessageType('2')"
          >
            邮件
          </button>
          <button
            class="type-pill"
            :class="{ active: urgeMessageTypes.includes('3') }"
            @tap="toggleUrgeMessageType('3')"
          >
            短信
          </button>
        </view>
        <textarea v-model="urgeMessage" class="urge-textarea" :maxlength="200" />
        <button class="submit" :disabled="urging" :loading="urging" @tap="submitUrge">发送催办</button>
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
.actions {
  display: flex;
  gap: 20rpx;
  margin-top: 28rpx;
}
.actions button {
  flex: 1;
  min-width: 0;
  height: 88rpx;
  border-radius: 999rpx;
  font-size: 28rpx;
  font-weight: 700;
}
.primary {
  background: #1769e0;
  color: #fff;
}
.secondary {
  background: #fff;
  color: #1769e0;
}
.danger {
  background: #fff1f1;
  color: #e5484d;
}
.mask {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: flex-end;
  background: rgb(15 23 42 / 45%);
}
.urge-panel {
  width: 100%;
  padding: 28rpx 28rpx 44rpx;
  border-radius: 24rpx 24rpx 0 0;
  background: #fff;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #17233d;
  font-size: 32rpx;
  font-weight: 800;
}
.panel-close {
  width: 64rpx;
  height: 64rpx;
  padding: 0;
  border-radius: 50%;
  background: #f2f4f7;
  color: #667085;
  font-size: 38rpx;
  line-height: 64rpx;
}
.type-row {
  display: flex;
  gap: 16rpx;
  margin-top: 28rpx;
}
.type-pill {
  min-width: 132rpx;
  height: 64rpx;
  border-radius: 999rpx;
  background: #f2f4f7;
  color: #667085;
  font-size: 26rpx;
  line-height: 64rpx;
}
.type-pill.active {
  background: #e8f1ff;
  color: #1769e0;
}
.urge-textarea {
  box-sizing: border-box;
  width: 100%;
  height: 180rpx;
  margin-top: 24rpx;
  padding: 20rpx;
  border-radius: 18rpx;
  background: #f7f8fb;
  color: #17233d;
  font-size: 28rpx;
  line-height: 1.5;
}
.submit {
  height: 88rpx;
  margin-top: 28rpx;
  border-radius: 999rpx;
  background: #1769e0;
  color: #fff;
  font-size: 28rpx;
  font-weight: 700;
}
</style>

<script lang="ts" setup>
import { listDefinitions } from '@/api/workflow/definition';
import { addLeave, getLeave, submitAndFlowStart, updateLeave, type LeaveForm } from '@/api/workflow/leave';
import { LEAVE_TYPE_OPTIONS } from '@/constants/workflow';
import { parseLocalDate, toDateOnly } from '@/utils/date';
import { hasPermi } from '@/utils/permission';
import { requestData } from '@/utils/request-data';
import { chooseActionOption, navigateBackLater, toast } from '@/utils/ui';
import { stringifyQuery } from '@/utils/url';

definePage({ style: { navigationBarTitleText: '请假申请' } });

interface PageData<T> {
  rows?: T[];
  total?: number;
}

interface UserOption {
  userId: string | number;
  userName?: string;
  nickName?: string;
  deptName?: string;
  phoneNumber?: string;
}

// 复制新业务表单时，主要替换 API、初始表单、校验规则和 buildSubmitPayload。
const countersignFlowCodes = ['leave4', 'leave5', 'leave6'];
const flowOptions = ref<Array<{ value: string; label: string }>>([]);
const flowCodeLocked = ref(false);
const submitting = ref(false);
const saving = ref(false);
const pageType = ref('');
const userPickerVisible = ref(false);
const userLoading = ref(false);
const userKeyword = ref('');
const userOptions = ref<UserOption[]>([]);
const countersignUsers = ref<UserOption[]>([]);
const form = reactive<LeaveForm>({
  id: undefined,
  flowCode: '',
  leaveType: '1',
  startDate: '',
  endDate: '',
  leaveDays: 1,
  remark: ''
});

const isEdit = computed(() => Boolean(form.id));
const editableStatus = computed(() => !form.status || ['draft', 'back', 'cancel'].includes(String(form.status)));
const readonlyRoute = computed(() => ['view', 'approval'].includes(pageType.value));
const readonlyForm = computed(() => readonlyRoute.value || (isEdit.value && !editableStatus.value));
const canAddLeave = computed(() => hasPermi('workflow:leave:add'));
const canEditLeave = computed(() => hasPermi('workflow:leave:edit'));
const canQueryLeave = computed(() => hasPermi('workflow:leave:query'));
const canSaveDraft = computed(
  () => !readonlyRoute.value && editableStatus.value && (isEdit.value ? canEditLeave.value : canAddLeave.value)
);
const canSubmit = computed(
  () => !readonlyRoute.value && editableStatus.value && canAddLeave.value && (!isEdit.value || canEditLeave.value)
);
const canSelectUsers = computed(() => hasPermi('system:user:list'));
const needCountersignUsers = computed(() => countersignFlowCodes.includes(String(form.flowCode || '')));
const countersignUserIds = computed(() => countersignUsers.value.map(item => String(item.userId)).filter(Boolean));
const countersignUserSummary = computed(() => {
  if (!canSelectUsers.value) {
    return '暂无选择权限';
  }
  if (!countersignUsers.value.length) {
    return '请选择';
  }
  return countersignUsers.value.map(userDisplayName).join('、');
});

function displayStatus(value?: string) {
  const textMap: Record<string, string> = {
    back: '已退回',
    cancel: '已撤销',
    draft: '草稿',
    finish: '已完成',
    invalid: '已作废',
    termination: '已终止',
    waiting: '待审核',
    restart: '重启'
  };
  return value ? textMap[value] || value : '未提交';
}

function typeName(value?: string) {
  return LEAVE_TYPE_OPTIONS.find(item => item.value === value)?.label || '请选择';
}

function flowName(value?: string) {
  return (
    flowOptions.value.find(item => item.value === value)?.label ||
    value ||
    (flowOptions.value.length ? '请选择' : '暂无可用流程定义')
  );
}

function userDisplayName(item: UserOption) {
  return item.nickName || item.userName || String(item.userId);
}

function changeFlowCode(event: any) {
  if (flowCodeLocked.value || readonlyForm.value) {
    return;
  }
  const option = flowOptions.value[Number(event.detail.value)];
  if (!option) {
    return;
  }
  form.flowCode = option.value;
  if (!needCountersignUsers.value) {
    countersignUsers.value = [];
  }
}

async function changeType() {
  if (readonlyForm.value) {
    return;
  }
  const option = await chooseActionOption(LEAVE_TYPE_OPTIONS);
  if (option) {
    form.leaveType = option.value;
  }
}

function calcDays() {
  if (!form.startDate || !form.endDate) {
    return;
  }
  const start = parseLocalDate(form.startDate)?.getTime();
  const end = parseLocalDate(form.endDate)?.getTime();
  if (start == null || end == null || Number.isNaN(start) || Number.isNaN(end) || end < start) {
    form.leaveDays = 1;
    return;
  }
  form.leaveDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
}

function onStartDateChange(event: any) {
  if (readonlyForm.value) {
    return;
  }
  form.startDate = event.detail.value;
  calcDays();
}

function onEndDateChange(event: any) {
  if (readonlyForm.value) {
    return;
  }
  form.endDate = event.detail.value;
  calcDays();
}

function validateForm(requireFlow = true) {
  if (requireFlow && !form.flowCode) {
    toast('请选择流程定义');
    return false;
  }
  if (!form.leaveType || !form.startDate || !form.endDate) {
    toast('请填写请假类型和时间');
    return false;
  }
  if (!form.remark) {
    toast('请输入请假原因');
    return false;
  }
  if (needCountersignUsers.value && !countersignUsers.value.length) {
    toast(canSelectUsers.value ? '请选择会签人员' : '暂无用户列表权限，无法选择会签人员');
    return false;
  }
  return true;
}

function buildCountersignUserList() {
  return countersignUserIds.value;
}

function buildSubmitPayload(data: LeaveForm) {
  return {
    ...data,
    flowCode: form.flowCode,
    params: {
      ...data.params,
      day: data.leaveDays,
      leaveDays: data.leaveDays,
      userList: buildCountersignUserList()
    }
  };
}

function isCountersignUserSelected(item: UserOption) {
  return countersignUsers.value.some(user => String(user.userId) === String(item.userId));
}

function toggleCountersignUser(item: UserOption) {
  if (readonlyForm.value || !canSelectUsers.value) {
    return;
  }
  const exists = isCountersignUserSelected(item);
  countersignUsers.value = exists
    ? countersignUsers.value.filter(user => String(user.userId) !== String(item.userId))
    : [...countersignUsers.value, item];
}

async function loadUsers() {
  if (!canSelectUsers.value) {
    return;
  }
  userLoading.value = true;
  try {
    const query = stringifyQuery({
      pageNum: 1,
      pageSize: 30,
      status: '0',
      userName: userKeyword.value || undefined
    });
    const data = await requestData<PageData<UserOption>>({ url: `/system/user/list?${query}`, method: 'GET' });
    userOptions.value = data.rows || [];
  } finally {
    userLoading.value = false;
  }
}

async function openUserPicker() {
  if (readonlyForm.value || !canSelectUsers.value) {
    return;
  }
  userPickerVisible.value = true;
  await loadUsers();
}

function closeUserPicker() {
  if (!userLoading.value) {
    userPickerVisible.value = false;
  }
}

async function saveDraft() {
  if (!canSaveDraft.value) {
    return;
  }
  if (!validateForm(false)) {
    return;
  }
  saving.value = true;
  try {
    const saved = form.id ? await updateLeave(form) : await addLeave(form);
    Object.assign(form, saved);
    toast('保存成功', 'success');
  } finally {
    saving.value = false;
  }
}

async function submit() {
  if (!canSubmit.value) {
    return;
  }
  if (!validateForm()) {
    return;
  }
  submitting.value = true;
  try {
    let payload = buildSubmitPayload(form);
    if (form.id) {
      const saved = await updateLeave(form);
      payload = buildSubmitPayload(saved);
    }
    const submitted = await submitAndFlowStart(payload);
    Object.assign(form, submitted);
    toast('提交成功', 'success');
    navigateBackLater();
  } finally {
    submitting.value = false;
  }
}

onLoad(async query => {
  pageType.value = String(query?.type || '');
  if (!readonlyRoute.value && hasPermi('workflow:definition:list')) {
    const definitions = await listDefinitions();
    flowOptions.value = (definitions.rows || [])
      .filter(item => item.isPublish === 1)
      .map(item => ({ value: item.flowCode, label: `${item.flowName}（${item.flowCode}）` }));
    if (!query?.id) {
      form.flowCode = flowOptions.value[0]?.value || '';
    }
  }
  if (!query?.id) {
    return;
  }
  if (!canQueryLeave.value) {
    toast('暂无查看权限');
    navigateBackLater();
    return;
  }
  const data = await getLeave(query.id);
  Object.assign(form, data);
  flowCodeLocked.value = Boolean(data.flowCode);
  form.flowCode = data.flowCode || flowOptions.value[0]?.value || '';
  form.startDate = toDateOnly(data.startDate);
  form.endDate = toDateOnly(data.endDate);
  calcDays();
});
</script>

<template>
  <view class="page">
    <view class="form-card">
      <view v-if="isEdit" class="field">
        <text class="label">当前状态</text>
        <view class="value">{{ displayStatus(form.status) }}</view>
      </view>
      <picker
        :range="flowOptions"
        range-key="label"
        :value="flowOptions.findIndex(item => item.value === form.flowCode)"
        :disabled="flowCodeLocked || readonlyForm || !flowOptions.length"
        @change="changeFlowCode"
      >
        <view class="field" :class="{ readonly: flowCodeLocked || readonlyForm }">
          <text class="label">流程定义</text>
          <view class="value">{{ flowName(form.flowCode) }}</view>
        </view>
      </picker>
      <view
        v-if="needCountersignUsers"
        class="field"
        :class="{ readonly: readonlyForm || !canSelectUsers }"
        @tap="openUserPicker"
      >
        <text class="label">会签人员</text>
        <view class="value ellipsis">{{ countersignUserSummary }}</view>
      </view>
      <view class="field" :class="{ readonly: readonlyForm }" @tap="changeType">
        <text class="label">请假类型</text>
        <view class="value">{{ typeName(form.leaveType) }}</view>
      </view>
      <picker mode="date" :value="form.startDate" :disabled="readonlyForm" @change="onStartDateChange">
        <view class="field">
          <text class="label">开始日期</text>
          <view class="value">{{ form.startDate || '请选择' }}</view>
        </view>
      </picker>
      <picker mode="date" :value="form.endDate" :disabled="readonlyForm" @change="onEndDateChange">
        <view class="field">
          <text class="label">结束日期</text>
          <view class="value">{{ form.endDate || '请选择' }}</view>
        </view>
      </picker>
      <view class="field">
        <text class="label">请假天数</text>
        <view class="value">{{ form.leaveDays || 1 }} 天</view>
      </view>
      <view class="textarea-field">
        <text class="label">请假原因</text>
        <textarea
          v-model="form.remark"
          class="textarea"
          :disabled="readonlyForm"
          :maxlength="300"
          placeholder="请输入请假原因"
        />
      </view>
    </view>

    <view v-if="canSaveDraft || canSubmit" class="actions">
      <button v-if="canSaveDraft" class="draft" :loading="saving" @tap="saveDraft">保存草稿</button>
      <button v-if="canSubmit" class="submit" :loading="submitting" @tap="submit">提交申请</button>
    </view>
    <view v-else-if="isEdit" class="readonly-tip">当前单据不可编辑</view>

    <view v-if="userPickerVisible" class="mask" @tap="closeUserPicker">
      <view class="user-panel" @tap.stop>
        <view class="panel-head">
          <text>会签人员</text>
          <button class="panel-close" @tap="closeUserPicker">关闭</button>
        </view>
        <view class="user-search">
          <input
            v-model="userKeyword"
            class="user-input"
            confirm-type="search"
            placeholder="按用户名称搜索"
            @confirm="loadUsers"
          />
          <button class="search-btn" :loading="userLoading" @tap="loadUsers">搜索</button>
        </view>
        <view v-if="!userOptions.length && !userLoading" class="user-empty">暂无可选用户</view>
        <view
          v-for="user in userOptions"
          :key="user.userId"
          :class="['user-option', isCountersignUserSelected(user) && 'selected']"
          @tap="toggleCountersignUser(user)"
        >
          <view class="user-main">
            <view class="user-name">{{ userDisplayName(user) }}</view>
            <view class="user-meta">
              {{ user.deptName || user.userName || '-' }}
              <text v-if="user.phoneNumber">· {{ user.phoneNumber }}</text>
            </view>
          </view>
          <view class="user-action">{{ isCountersignUserSelected(user) ? '已选' : '选择' }}</view>
        </view>
        <button class="done-btn" @tap="closeUserPicker">
          完成 {{ countersignUsers.length ? `(${countersignUsers.length})` : '' }}
        </button>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 104rpx;
  padding: 0 30rpx;
  border-bottom: 1rpx solid #eef1f6;
}
.field.readonly {
  background: #fbfcfe;
}
.label {
  color: #344054;
  font-size: 28rpx;
  font-weight: 600;
}
.value {
  color: #17233d;
  font-size: 28rpx;
}
.value.ellipsis {
  max-width: 440rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: right;
}
.textarea-field {
  padding: 30rpx;
}
.textarea {
  width: 100%;
  height: 200rpx;
  box-sizing: border-box;
  margin-top: 18rpx;
  padding: 22rpx;
  border-radius: 18rpx;
  background: #f4f6fa;
  color: #17233d;
  font-size: 28rpx;
}
.actions {
  display: flex;
  gap: 20rpx;
  margin-top: 34rpx;
}
.actions button {
  flex: 1;
  height: 92rpx;
  border-radius: 999rpx;
  font-size: 30rpx;
  font-weight: 700;
}
.draft {
  background: #fff;
  color: #1769e0;
}
.submit {
  background: #1769e0;
  color: #fff;
}
.readonly-tip {
  margin-top: 28rpx;
  padding: 28rpx;
  border-radius: 20rpx;
  background: #fff;
  color: #98a2b3;
  text-align: center;
  font-size: 26rpx;
}
.mask {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: flex-end;
  background: rgb(15 23 42 / 45%);
}
.user-panel {
  width: 100%;
  max-height: 78vh;
  box-sizing: border-box;
  padding: 28rpx 28rpx calc(28rpx + env(safe-area-inset-bottom));
  border-radius: 28rpx 28rpx 0 0;
  background: #fff;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-bottom: 20rpx;
  color: #17233d;
  font-size: 32rpx;
  font-weight: 800;
}
.panel-close {
  width: 112rpx;
  height: 56rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #f4f6fa;
  color: #667085;
  font-size: 24rpx;
  line-height: 56rpx;
}
.user-search {
  display: flex;
  gap: 16rpx;
  margin-bottom: 18rpx;
}
.user-input {
  flex: 1;
  height: 72rpx;
  box-sizing: border-box;
  padding: 0 22rpx;
  border-radius: 16rpx;
  background: #f4f6fa;
  color: #17233d;
  font-size: 26rpx;
}
.search-btn {
  width: 132rpx;
  height: 72rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #1769e0;
  color: #fff;
  font-size: 26rpx;
  line-height: 72rpx;
}
.user-empty {
  padding: 52rpx 0;
  color: #98a2b3;
  text-align: center;
  font-size: 24rpx;
}
.user-option {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 22rpx 0;
  border-top: 1rpx solid #eef1f6;
}
.user-option.selected {
  margin: 0 -12rpx;
  padding-right: 12rpx;
  padding-left: 12rpx;
  border-radius: 16rpx;
  background: #eef6ff;
}
.user-main {
  flex: 1;
  min-width: 0;
}
.user-name {
  color: #17233d;
  font-size: 28rpx;
  font-weight: 700;
}
.user-meta {
  margin-top: 8rpx;
  overflow: hidden;
  color: #8a93a5;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.user-action {
  flex-shrink: 0;
  color: #1769e0;
  font-size: 26rpx;
  font-weight: 700;
}
.done-btn {
  height: 84rpx;
  margin: 24rpx 0 0;
  border-radius: 999rpx;
  background: #1769e0;
  color: #fff;
  font-size: 28rpx;
  font-weight: 700;
  line-height: 84rpx;
}
</style>

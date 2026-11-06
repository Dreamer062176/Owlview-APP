<script lang="ts" setup>
import { flowHisTaskList } from '@/api/workflow/instance';
import { getLeave, type LeaveVO } from '@/api/workflow/leave';
import {
  backProcess,
  completeTask,
  getBackTaskNode,
  getNextNodeList,
  getTask,
  terminationTask,
  type BackTaskNode,
  type FlowNextNodeVO,
  type FlowTaskVO
} from '@/api/workflow/task';
import WorkflowProgress from '@/components/workflow-progress/workflow-progress.vue';
import { businessStatusText, LEAVE_TYPE_TEXT } from '@/constants/workflow';
import { pickFiles, previewOssFile, type OssUploadVO, uploadOssFile } from '@/utils/oss-file';
import { hasPermi } from '@/utils/permission';
import { requestData } from '@/utils/request-data';
import { confirmAction, navigateBackLater, successToast, toast } from '@/utils/ui';
import { safeDecodeURIComponent, stringifyQuery } from '@/utils/url';
import { isLeaveWorkflowForm, resolveWorkflowFormConfig } from '@/utils/workflow-form';

definePage({ style: { navigationBarTitleText: '审批详情' } });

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

type TaskOperationType = 'transferTask' | 'delegateTask' | 'addSignature' | 'reductionSignature';
type UserPickerMode = 'operation' | 'copy' | 'pop';

const taskId = ref<string | number>('');
const readonly = ref(false);
const task = ref<FlowTaskVO | null>(null);
const leave = ref<LeaveVO | null>(null);
const historyTasks = ref<FlowTaskVO[]>([]);
const backNodes = ref<BackTaskNode[]>([]);
const backNodeIndex = ref(0);
const loading = ref(false);
const submitting = ref(false);
const uploading = ref(false);
const comment = ref('同意');
const messageTypes = ref<string[]>(['1']);
const attachments = ref<OssUploadVO[]>([]);
const copyUsers = ref<UserOption[]>([]);
const nextNodes = ref<FlowNextNodeVO[]>([]);
const assigneeMap = ref<Record<string, string>>({});
const assigneeNameMap = ref<Record<string, string>>({});
const operationVisible = ref(false);
const userPickerMode = ref<UserPickerMode>('operation');
const operationType = ref<TaskOperationType>('transferTask');
const popNodeCode = ref('');
const operationKeyword = ref('');
const operationUsers = ref<UserOption[]>([]);
const selectedOperationUserIds = ref<Array<string | number>>([]);
const operationLoading = ref(false);

const selectedBackNode = computed(() => backNodes.value[backNodeIndex.value]);
const attachmentIds = computed(() =>
  attachments.value
    .map(item => item.ossId)
    .filter(Boolean)
    .join(',')
);
const operationTitle = computed(() => {
  const titleMap: Record<TaskOperationType, string> = {
    transferTask: '转办',
    delegateTask: '委托',
    addSignature: '加签',
    reductionSignature: '减签'
  };
  return titleMap[operationType.value];
});
const isMultiUserOperation = computed(() => operationType.value === 'addSignature');
const isReductionOperation = computed(() => operationType.value === 'reductionSignature');
const canSelectUsers = computed(() => hasPermi('system:user:list'));
const isWaitingTask = computed(() => !readonly.value && task.value?.flowStatus === 'waiting');
const canApprove = computed(() => isWaitingTask.value);
const canBack = computed(() => isWaitingTask.value && taskButtonVisible('back'));
const canUploadApprovalFile = computed(
  () => isWaitingTask.value && (taskButtonVisible('file') || taskButtonVisible('back'))
);
const canCopy = computed(() => isWaitingTask.value && taskButtonVisible('copy'));
const canPop = computed(() => isWaitingTask.value && taskButtonVisible('pop') && nextNodes.value.length > 0);
const canTransfer = computed(() => isWaitingTask.value && taskButtonVisible('transfer'));
const canDelegate = computed(() => isWaitingTask.value && taskButtonVisible('trust'));
const canTerminate = computed(() => isWaitingTask.value && taskButtonVisible('termination'));
const canAddSign = computed(
  () => isWaitingTask.value && Number(task.value?.nodeRatio || 0) > 0 && taskButtonVisible('addSign')
);
const canSubSign = computed(
  () => isWaitingTask.value && Number(task.value?.nodeRatio || 0) > 0 && taskButtonVisible('subSign')
);
const businessFormConfig = computed(() => resolveWorkflowFormConfig(task.value?.formPath));
const canQueryBusinessForm = computed(() => {
  const permission = businessFormConfig.value?.permissions?.query;
  return Boolean(businessFormConfig.value && (!permission || hasPermi(permission)));
});
const showInlineLeave = computed(() => Boolean(leave.value));
const showUnsupportedBusinessForm = computed(() => Boolean(task.value?.formPath && !businessFormConfig.value));
const showNoBusinessFormPermission = computed(() =>
  Boolean(task.value?.formPath && businessFormConfig.value && !canQueryBusinessForm.value)
);
const selectedPopNode = computed(() => nextNodes.value.find(item => item.nodeCode === popNodeCode.value));
const isMultiUserPicker = computed(
  () => userPickerMode.value === 'copy' || userPickerMode.value === 'pop' || operationType.value === 'addSignature'
);
const operationPanelTitle = computed(() => {
  if (userPickerMode.value === 'copy') {
    return '抄送人员';
  }
  if (userPickerMode.value === 'pop') {
    return selectedPopNode.value?.nodeName ? `选择${selectedPopNode.value.nodeName}` : '下一步审批人';
  }
  return `${operationTitle.value}${isReductionOperation.value ? '人员' : '给'}`;
});
const copyUserSummary = computed(() => copyUsers.value.map(userDisplayName).join('、') || '请选择抄送人');

function isLeaveTask(item: FlowTaskVO) {
  if (isLeaveWorkflowForm(item.formPath)) {
    return true;
  }
  if (item.formPath) {
    return false;
  }
  const flowCode = String(item.flowCode || '').toLowerCase();
  const flowName = String(item.flowName || '');
  return flowCode.includes('leave') || flowName.includes('请假');
}

function taskButtonVisible(code: string) {
  const buttonList = task.value?.buttonList;
  if (!buttonList?.length) {
    return false;
  }
  return buttonList.some(item => item.code === code && item.show);
}

function userDisplayName(item: UserOption) {
  return item.nickName || item.userName || String(item.userId);
}

function userActionText(item: UserOption) {
  if (userPickerMode.value === 'copy' || userPickerMode.value === 'pop' || isMultiUserOperation.value) {
    return isOperationUserSelected(item) ? '已选' : '选择';
  }
  return isReductionOperation.value ? '减签' : '选择';
}

function isOperationUserSelected(item: UserOption) {
  if (userPickerMode.value === 'copy') {
    return copyUsers.value.some(user => String(user.userId) === String(item.userId));
  }
  if (userPickerMode.value === 'pop') {
    return selectedOperationUserIds.value.map(String).includes(String(item.userId));
  }
  return selectedOperationUserIds.value.map(String).includes(String(item.userId));
}

function nextNodeAssigneeText(item: FlowNextNodeVO) {
  return assigneeNameMap.value[item.nodeCode] || '请选择审批人';
}

function normalizeUserIds(value?: string | Array<string | number>) {
  if (Array.isArray(value)) {
    return value.map(String).filter(Boolean);
  }
  return String(value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function toggleMessageType(type: string) {
  if (type === '1') {
    return;
  }
  messageTypes.value = messageTypes.value.includes(type)
    ? messageTypes.value.filter(item => item !== type)
    : [...messageTypes.value, type];
}

async function chooseAttachment() {
  if (uploading.value) {
    return;
  }
  const files = await pickFiles();
  if (!files.length) {
    return;
  }
  uploading.value = true;
  try {
    for (const file of files) {
      const filePath = file.path || file.tempFilePath;
      if (!filePath) {
        continue;
      }
      const uploaded = await uploadOssFile(filePath, 'workflow');
      attachments.value.push(uploaded);
    }
    successToast('上传成功');
  } finally {
    uploading.value = false;
  }
}

function removeAttachment(index: number) {
  attachments.value.splice(index, 1);
}

function previewAttachment(item: OssUploadVO) {
  previewOssFile(item, attachments.value);
}

async function loadBusinessDetail(item: FlowTaskVO) {
  leave.value = null;
  if (!item.businessId || !canQueryBusinessForm.value || !isLeaveTask(item)) {
    return;
  }
  leave.value = await getLeave(item.businessId);
}

async function loadHistory(item: FlowTaskVO) {
  historyTasks.value = [];
  if (!item.instanceId && !item.businessId) {
    return;
  }
  const data = await flowHisTaskList({ businessId: item.businessId, instanceId: item.instanceId });
  historyTasks.value = data.list || [];
}

async function loadOperationUsers() {
  if (userPickerMode.value !== 'operation' || !isReductionOperation.value) {
    if (!canSelectUsers.value) {
      toast('暂无用户列表权限');
      operationUsers.value = [];
      return;
    }
  }
  if (userPickerMode.value === 'pop' && !normalizeUserIds(selectedPopNode.value?.permissionFlag).length) {
    toast('没有可选择的审批人');
    operationUsers.value = [];
    return;
  }
  if (userPickerMode.value === 'operation' && !isReductionOperation.value && !canSelectUsers.value) {
    toast('暂无用户列表权限');
    operationUsers.value = [];
    return;
  }
  operationLoading.value = true;
  try {
    if (isReductionOperation.value) {
      operationUsers.value = await requestData<UserOption[]>({
        url: `/workflow/task/currentTaskAllUser/${taskId.value}`,
        method: 'GET'
      });
      return;
    }
    const permittedUserIds =
      userPickerMode.value === 'pop' ? normalizeUserIds(selectedPopNode.value?.permissionFlag).join(',') : undefined;
    const query = stringifyQuery({
      pageNum: 1,
      pageSize: 30,
      status: '0',
      userName: operationKeyword.value || undefined,
      userIds: permittedUserIds
    });
    const data = await requestData<PageData<UserOption>>({ url: `/system/user/list?${query}`, method: 'GET' });
    operationUsers.value = data.rows || [];
  } finally {
    operationLoading.value = false;
  }
}

async function openTaskOperation(type: TaskOperationType) {
  userPickerMode.value = 'operation';
  operationType.value = type;
  operationKeyword.value = '';
  operationUsers.value = [];
  selectedOperationUserIds.value = [];
  operationVisible.value = true;
  await loadOperationUsers();
}

async function openCopyPicker() {
  userPickerMode.value = 'copy';
  operationKeyword.value = '';
  operationUsers.value = [];
  selectedOperationUserIds.value = [];
  operationVisible.value = true;
  await loadOperationUsers();
}

async function openPopPicker(node: FlowNextNodeVO) {
  userPickerMode.value = 'pop';
  popNodeCode.value = node.nodeCode;
  operationKeyword.value = '';
  operationUsers.value = [];
  selectedOperationUserIds.value = assigneeMap.value[node.nodeCode] ? assigneeMap.value[node.nodeCode].split(',') : [];
  operationVisible.value = true;
  await loadOperationUsers();
}

function closeTaskOperation() {
  if (submitting.value) {
    return;
  }
  operationVisible.value = false;
}

function toggleOperationUser(user: UserOption) {
  if (userPickerMode.value === 'copy') {
    const exists = copyUsers.value.some(item => String(item.userId) === String(user.userId));
    copyUsers.value = exists
      ? copyUsers.value.filter(item => String(item.userId) !== String(user.userId))
      : [...copyUsers.value, user];
    return;
  }
  if (userPickerMode.value === 'pop') {
    const exists = isOperationUserSelected(user);
    selectedOperationUserIds.value = exists
      ? selectedOperationUserIds.value.filter(id => String(id) !== String(user.userId))
      : [...selectedOperationUserIds.value, user.userId];
    assigneeMap.value[popNodeCode.value] = selectedOperationUserIds.value.map(String).join(',');
    assigneeNameMap.value[popNodeCode.value] = operationUsers.value
      .filter(item => selectedOperationUserIds.value.map(String).includes(String(item.userId)))
      .map(userDisplayName)
      .join('、');
    return;
  }
  if (!isMultiUserOperation.value) {
    return;
  }
  const exists = isOperationUserSelected(user);
  selectedOperationUserIds.value = exists
    ? selectedOperationUserIds.value.filter(id => String(id) !== String(user.userId))
    : [...selectedOperationUserIds.value, user.userId];
}

async function submitTaskOperation(user: UserOption) {
  if (userPickerMode.value === 'copy' || userPickerMode.value === 'pop') {
    toggleOperationUser(user);
    return;
  }
  if (!taskId.value || !user.userId) {
    return;
  }
  if (isMultiUserOperation.value) {
    toggleOperationUser(user);
    return;
  }
  if (isReductionOperation.value) {
    await submitReductionUser(user);
    return;
  }
  const confirmed = await confirmAction(
    `确认${operationTitle.value}`,
    `确认将当前任务${operationTitle.value}给“${userDisplayName(user)}”？`
  );
  if (!confirmed) {
    return;
  }
  submitting.value = true;
  try {
    await requestData<void>({
      url: `/workflow/task/taskOperation/${operationType.value}`,
      method: 'POST',
      data: {
        taskId: taskId.value,
        userId: String(user.userId),
        message: comment.value || operationTitle.value,
        messageType: ['1']
      }
    });
    successToast('操作成功');
    operationVisible.value = false;
    navigateBackLater();
  } finally {
    submitting.value = false;
  }
}

async function submitAddSignature() {
  if (!taskId.value || !selectedOperationUserIds.value.length) {
    toast('请选择加签人员');
    return;
  }
  const confirmed = await confirmAction('确认加签', `确认加签 ${selectedOperationUserIds.value.length} 人？`);
  if (!confirmed) {
    return;
  }
  submitting.value = true;
  try {
    await requestData<void>({
      url: '/workflow/task/taskOperation/addSignature',
      method: 'POST',
      data: {
        taskId: taskId.value,
        userIds: selectedOperationUserIds.value.map(String),
        message: comment.value || '加签',
        messageType: ['1']
      }
    });
    successToast('操作成功');
    operationVisible.value = false;
    navigateBackLater();
  } finally {
    submitting.value = false;
  }
}

async function submitReductionUser(user: UserOption) {
  if (!taskId.value || !user.userId) {
    return;
  }
  const confirmed = await confirmAction('确认减签', `确认将“${userDisplayName(user)}”从当前节点减签？`);
  if (!confirmed) {
    return;
  }
  submitting.value = true;
  try {
    await requestData<void>({
      url: '/workflow/task/taskOperation/reductionSignature',
      method: 'POST',
      data: {
        taskId: taskId.value,
        userIds: [String(user.userId)],
        message: comment.value || '减签',
        messageType: ['1']
      }
    });
    successToast('操作成功');
    operationVisible.value = false;
    navigateBackLater();
  } finally {
    submitting.value = false;
  }
}

async function loadBackNodes(item: FlowTaskVO) {
  backNodes.value = [];
  backNodeIndex.value = 0;
  if (readonly.value || !item.nodeCode || !taskButtonVisible('back')) {
    return;
  }
  backNodes.value = await getBackTaskNode(item.id, item.nodeCode);
}

async function loadNextNodes(item: FlowTaskVO) {
  nextNodes.value = [];
  assigneeMap.value = {};
  assigneeNameMap.value = {};
  if (readonly.value || !taskButtonVisible('pop')) {
    return;
  }
  nextNodes.value = await getNextNodeList({ taskId: item.id, variables: {} });
}

async function loadDetail() {
  if (!taskId.value) {
    return;
  }
  loading.value = true;
  try {
    if (!readonly.value) {
      task.value = await getTask(taskId.value);
      copyUsers.value = (task.value.copyList || []).map(item => ({
        userId: item.userId,
        nickName: item.nickName,
        userName: item.userName
      }));
    }
    if (task.value) {
      await Promise.allSettled([
        loadBusinessDetail(task.value),
        loadHistory(task.value),
        loadBackNodes(task.value),
        loadNextNodes(task.value)
      ]);
    }
  } finally {
    loading.value = false;
  }
}

async function approve() {
  if (!taskId.value || !canApprove.value) {
    return;
  }
  if (canPop.value) {
    const missingNode = nextNodes.value.find(item => !assigneeMap.value[item.nodeCode]);
    if (missingNode) {
      toast(`请选择${missingNode.nodeName || '下一步审批人'}`);
      return;
    }
  }
  const confirmed = await confirmAction('确认同意', '确认提交当前审批意见？');
  if (!confirmed) {
    return;
  }
  submitting.value = true;
  try {
    await completeTask({
      taskId: taskId.value,
      message: comment.value || '同意',
      variables: {},
      assigneeMap: canPop.value ? assigneeMap.value : {},
      messageType: messageTypes.value,
      flowCopyList: copyUsers.value.map(item => ({ userId: item.userId, nickName: userDisplayName(item) })),
      fileId: attachmentIds.value || undefined
    });
    successToast('审批成功');
    navigateBackLater();
  } finally {
    submitting.value = false;
  }
}

async function rejectTask() {
  if (!taskId.value || !canBack.value) {
    return;
  }
  if (!selectedBackNode.value?.nodeCode) {
    toast('当前任务没有可驳回节点');
    return;
  }
  const confirmed = await confirmAction('确认驳回', `确认驳回到“${selectedBackNode.value.nodeName}”？`);
  if (!confirmed) {
    return;
  }
  submitting.value = true;
  try {
    await backProcess({
      taskId: taskId.value,
      nodeCode: selectedBackNode.value.nodeCode,
      message: comment.value || '驳回',
      variables: {},
      messageType: messageTypes.value,
      fileId: attachmentIds.value || undefined
    });
    successToast('已驳回');
    navigateBackLater();
  } finally {
    submitting.value = false;
  }
}

async function terminateCurrentTask() {
  if (!taskId.value) {
    return;
  }
  const confirmed = await confirmAction('确认终止', '终止后当前审批流程会结束，确认继续？');
  if (!confirmed) {
    return;
  }
  submitting.value = true;
  try {
    await terminationTask({ taskId: taskId.value, comment: comment.value || '终止' });
    successToast('已终止');
    navigateBackLater();
  } finally {
    submitting.value = false;
  }
}

function onBackNodeChange(event: any) {
  backNodeIndex.value = Number(event.detail.value || 0);
}

onLoad(query => {
  taskId.value = query?.id || '';
  readonly.value = query?.readonly === '1';
  if (readonly.value) {
    task.value = {
      id: taskId.value,
      businessId: query?.businessId,
      instanceId: query?.instanceId,
      businessTitle: safeDecodeURIComponent(query?.businessTitle),
      businessCode: safeDecodeURIComponent(query?.businessCode),
      flowName: safeDecodeURIComponent(query?.flowName),
      flowCode: safeDecodeURIComponent(query?.flowCode),
      formCustom: safeDecodeURIComponent(query?.formCustom),
      formPath: safeDecodeURIComponent(query?.formPath),
      nodeName: safeDecodeURIComponent(query?.nodeName),
      createByName: safeDecodeURIComponent(query?.createByName),
      flowStatusName: safeDecodeURIComponent(query?.flowStatusName)
    };
  }
  loadDetail();
});
</script>

<template>
  <view class="page">
    <view v-if="task" class="detail-card">
      <view class="detail-title">{{ task.businessTitle || task.flowName || '审批任务' }}</view>
      <view class="row">
        <text>业务编码</text>
        <text>{{ task.businessCode || '-' }}</text>
      </view>
      <view class="row">
        <text>流程名称</text>
        <text>{{ task.flowName || '-' }}</text>
      </view>
      <view class="row">
        <text>当前节点</text>
        <text>{{ task.nodeName || '-' }}</text>
      </view>
      <view class="row">
        <text>申请人</text>
        <text>{{ task.createByName || '-' }}</text>
      </view>
      <view class="row">
        <text>流程状态</text>
        <text>{{ businessStatusText(task.flowStatus, task.flowStatusName) }}</text>
      </view>
    </view>
    <view v-else-if="!loading" class="empty">任务不存在或已处理</view>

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
      <view class="form-tip">暂无业务表单查看权限</view>
    </view>
    <view v-else-if="showUnsupportedBusinessForm" class="detail-card mt">
      <view class="section-title">业务表单</view>
      <view class="form-tip">该业务表单暂未适配移动端</view>
    </view>

    <workflow-history-list :tasks="historyTasks" title="审批记录" />

    <view v-if="isWaitingTask" class="opinion-card">
      <view class="section-title">审批意见</view>
      <textarea v-model="comment" class="textarea" :maxlength="300" placeholder="请输入审批意见" />
    </view>

    <view v-if="isWaitingTask" class="opinion-card">
      <view class="section-title">消息提醒</view>
      <view class="type-row">
        <button class="type-pill active" disabled>站内信</button>
        <button class="type-pill" :class="{ active: messageTypes.includes('2') }" @tap="toggleMessageType('2')">
          邮件
        </button>
        <button class="type-pill" :class="{ active: messageTypes.includes('3') }" @tap="toggleMessageType('3')">
          短信
        </button>
      </view>
    </view>

    <view v-if="canCopy" class="opinion-card">
      <view class="section-line">
        <view class="section-title no-margin">抄送</view>
        <button class="upload-btn" @tap="openCopyPicker">选择</button>
      </view>
      <view class="copy-summary">{{ copyUserSummary }}</view>
    </view>

    <view v-if="canPop" class="opinion-card">
      <view class="section-title">下一步审批人</view>
      <view v-for="node in nextNodes" :key="node.nodeCode" class="next-node" @tap="openPopPicker(node)">
        <view class="next-node-main">
          <view class="next-node-name">{{ node.nodeName || node.nodeCode }}</view>
          <view class="next-node-users">{{ nextNodeAssigneeText(node) }}</view>
        </view>
        <view class="next-node-action">选择</view>
      </view>
    </view>

    <view v-if="canUploadApprovalFile" class="opinion-card">
      <view class="section-line">
        <view class="section-title no-margin">审批附件</view>
        <button class="upload-btn" :loading="uploading" @tap="chooseAttachment">上传</button>
      </view>
      <view v-if="!attachments.length" class="attachment-empty">未上传附件</view>
      <view v-for="(item, index) in attachments" :key="item.ossId || item.url" class="attachment-item">
        <view class="attachment-info" @tap="previewAttachment(item)">
          <view class="attachment-name">{{ item.fileName || '附件' }}</view>
          <view class="attachment-url">{{ item.ossId }}</view>
        </view>
        <button class="remove-btn" @tap="removeAttachment(index)">删除</button>
      </view>
    </view>

    <view v-if="canBack && backNodes.length" class="opinion-card">
      <view class="section-title">驳回节点</view>
      <picker :range="backNodes" range-key="nodeName" :value="backNodeIndex" @change="onBackNodeChange">
        <view class="picker-value">{{ selectedBackNode?.nodeName || '请选择驳回节点' }}</view>
      </picker>
    </view>

    <view v-if="canTransfer || canDelegate || canAddSign || canSubSign || canTerminate" class="opinion-card">
      <view class="section-title">任务操作</view>
      <view class="quick-actions">
        <button v-if="canTransfer" class="quick-btn" :disabled="submitting" @tap="openTaskOperation('transferTask')">
          转办
        </button>
        <button v-if="canDelegate" class="quick-btn" :disabled="submitting" @tap="openTaskOperation('delegateTask')">
          委托
        </button>
        <button v-if="canAddSign" class="quick-btn" :disabled="submitting" @tap="openTaskOperation('addSignature')">
          加签
        </button>
        <button
          v-if="canSubSign"
          class="quick-btn"
          :disabled="submitting"
          @tap="openTaskOperation('reductionSignature')"
        >
          减签
        </button>
        <button v-if="canTerminate" class="quick-btn danger" :disabled="submitting" @tap="terminateCurrentTask">
          终止
        </button>
      </view>
    </view>

    <view v-if="canApprove || canBack" class="action-bar">
      <button v-if="canBack" class="reject" :disabled="submitting || !backNodes.length" @tap="rejectTask">退回</button>
      <button v-if="canApprove" class="approve" :loading="submitting" :disabled="!task" @tap="approve">提交</button>
    </view>

    <view v-if="operationVisible" class="operation-mask" @tap="closeTaskOperation">
      <view class="operation-panel" @tap.stop>
        <view class="operation-head">
          <view class="operation-title">{{ operationPanelTitle }}</view>
          <button class="operation-close" @tap="closeTaskOperation">关闭</button>
        </view>
        <view v-if="!isReductionOperation" class="operation-search">
          <input
            v-model="operationKeyword"
            class="operation-input"
            confirm-type="search"
            placeholder="按用户名称搜索"
            @confirm="loadOperationUsers"
          />
          <button class="operation-search-btn" :loading="operationLoading" @tap="loadOperationUsers">搜索</button>
        </view>
        <view v-if="!operationUsers.length && !operationLoading" class="operation-empty">暂无可选用户</view>
        <view
          v-for="user in operationUsers"
          :key="user.userId"
          :class="['user-option', isOperationUserSelected(user) && 'selected']"
          @tap="submitTaskOperation(user)"
        >
          <view class="user-main">
            <view class="user-name">{{ userDisplayName(user) }}</view>
            <view class="user-meta">
              {{ user.deptName || user.userName || '-' }}
              <text v-if="user.phoneNumber">· {{ user.phoneNumber }}</text>
            </view>
          </view>
          <view class="user-action">{{ userActionText(user) }}</view>
        </view>
        <button v-if="userPickerMode !== 'operation'" class="operation-submit" @tap="closeTaskOperation">完成</button>
        <button
          v-if="userPickerMode === 'operation' && isMultiUserOperation"
          class="operation-submit"
          :loading="submitting"
          :disabled="!selectedOperationUserIds.length"
          @tap="submitAddSignature"
        >
          确认加签 {{ selectedOperationUserIds.length ? `(${selectedOperationUserIds.length})` : '' }}
        </button>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.opinion-card {
  margin-top: 20rpx;
}
.section-title {
  margin-bottom: 18rpx;
  font-size: 30rpx;
  font-weight: 700;
}
.section-title.no-margin {
  margin-bottom: 0;
}
.section-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-bottom: 18rpx;
}
.form-path {
  margin-top: 8rpx;
  color: #8a93a5;
  font-size: 24rpx;
}
.form-tip {
  color: #98a2b3;
  font-size: 24rpx;
}
.open-form-btn {
  width: 132rpx;
  height: 60rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #eef6ff;
  color: #1769e0;
  font-size: 24rpx;
  line-height: 60rpx;
}
.upload-btn {
  width: 132rpx;
  height: 60rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #eef6ff;
  color: #1769e0;
  font-size: 24rpx;
  line-height: 60rpx;
}
.textarea {
  width: 100%;
  height: 180rpx;
  box-sizing: border-box;
  padding: 22rpx;
  border-radius: 18rpx;
  background: #f4f6fa;
  color: #17233d;
  font-size: 28rpx;
}
.type-row {
  display: flex;
  gap: 16rpx;
}
.type-pill {
  min-width: 132rpx;
  height: 64rpx;
  margin: 0;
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
.copy-summary {
  overflow: hidden;
  color: #667085;
  font-size: 26rpx;
  line-height: 1.6;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.next-node {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 20rpx 0;
  border-top: 1rpx solid #eef1f6;
}
.next-node-main {
  flex: 1;
  min-width: 0;
}
.next-node-name {
  color: #17233d;
  font-size: 27rpx;
  font-weight: 700;
}
.next-node-users {
  margin-top: 8rpx;
  overflow: hidden;
  color: #8a93a5;
  font-size: 24rpx;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.next-node-action {
  flex-shrink: 0;
  color: #1769e0;
  font-size: 26rpx;
  font-weight: 700;
}
.picker-value {
  height: 76rpx;
  padding: 0 24rpx;
  border-radius: 18rpx;
  background: #f4f6fa;
  color: #17233d;
  font-size: 28rpx;
  line-height: 76rpx;
}
.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 18rpx;
}
.quick-btn {
  flex: 1 0 30%;
  min-width: 150rpx;
  height: 72rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #eef6ff;
  color: #1769e0;
  font-size: 26rpx;
  font-weight: 700;
  line-height: 72rpx;
}
.quick-btn.danger {
  background: #fff1f1;
  color: #e5484d;
}
.attachment-empty {
  padding: 28rpx 0;
  color: #98a2b3;
  text-align: center;
  font-size: 24rpx;
}
.attachment-item {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 18rpx 0;
  border-top: 1rpx solid #eef1f6;
}
.attachment-info {
  flex: 1;
  min-width: 0;
}
.attachment-name {
  overflow: hidden;
  color: #17233d;
  font-size: 26rpx;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.attachment-url {
  margin-top: 6rpx;
  color: #98a2b3;
  font-size: 22rpx;
}
.remove-btn {
  width: 112rpx;
  height: 54rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #fff1f1;
  color: #e5484d;
  font-size: 22rpx;
  line-height: 54rpx;
}
.action-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  gap: 20rpx;
  padding: 20rpx 28rpx calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -10rpx 30rpx rgba(23, 35, 61, 0.08);
}
.action-bar button {
  flex: 1;
  height: 88rpx;
  border-radius: 999rpx;
  font-size: 30rpx;
  font-weight: 700;
}
.reject {
  background: #fff1f1;
  color: #e5484d;
}
.approve {
  background: #1769e0;
  color: #fff;
}
.operation-mask {
  position: fixed;
  z-index: 20;
  inset: 0;
  display: flex;
  align-items: flex-end;
  background: rgba(23, 35, 61, 0.42);
}
.operation-panel {
  width: 100%;
  max-height: 78vh;
  box-sizing: border-box;
  padding: 28rpx 28rpx calc(28rpx + env(safe-area-inset-bottom));
  border-radius: 28rpx 28rpx 0 0;
  background: #fff;
}
.operation-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-bottom: 20rpx;
}
.operation-title {
  color: #17233d;
  font-size: 32rpx;
  font-weight: 800;
}
.operation-close {
  width: 112rpx;
  height: 56rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #f4f6fa;
  color: #667085;
  font-size: 24rpx;
  line-height: 56rpx;
}
.operation-search {
  display: flex;
  gap: 16rpx;
  margin-bottom: 18rpx;
}
.operation-input {
  flex: 1;
  height: 72rpx;
  box-sizing: border-box;
  padding: 0 22rpx;
  border-radius: 16rpx;
  background: #f4f6fa;
  color: #17233d;
  font-size: 26rpx;
}
.operation-search-btn {
  width: 132rpx;
  height: 72rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #1769e0;
  color: #fff;
  font-size: 26rpx;
  line-height: 72rpx;
}
.operation-empty {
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
.operation-submit {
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

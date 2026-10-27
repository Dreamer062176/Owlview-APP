import { toast } from '@/utils/ui';
import { appendQuery } from '@/utils/url';

export interface WorkflowFormRoute {
  businessId?: string | number;
  instanceId?: string | number;
  taskId?: string | number;
  type?: 'add' | 'update' | 'view' | 'approval' | string;
  formPath?: string;
  formCustom?: string;
}

export interface WorkflowFormPermissions {
  list?: string;
  query?: string;
  add?: string;
  edit?: string;
  remove?: string;
}

export interface WorkflowFormConfig {
  pcPath: string;
  appPath: string;
  title: string;
  description?: string;
  icon?: string;
  color?: string;
  listPath?: string;
  status?: 'available' | 'todo';
  permissions?: WorkflowFormPermissions;
}

const workflowFormConfigs: WorkflowFormConfig[] = [
  {
    pcPath: '/workflow/leaveEdit/index',
    appPath: '/pages/apply/leave-form',
    title: '请假申请',
    description: '请假、调休等休假申请',
    icon: 'i-carbon-calendar',
    color: '#1769e0',
    listPath: '/pages/apply/leave-list',
    status: 'available',
    permissions: {
      list: 'workflow:leave:list',
      query: 'workflow:leave:query',
      add: 'workflow:leave:add',
      edit: 'workflow:leave:edit',
      remove: 'workflow:leave:remove'
    }
  },
  {
    pcPath: '/workflow/purchaseEdit/index',
    appPath: '',
    title: '采购申请',
    description: '物资、服务采购审批',
    icon: 'i-carbon-shopping-cart',
    color: '#0f9f6e',
    status: 'todo'
  },
  {
    pcPath: '/workflow/overtimeEdit/index',
    appPath: '',
    title: '加班申请',
    description: '加班登记与审批',
    icon: 'i-carbon-time',
    color: '#b7791f',
    status: 'todo'
  },
  {
    pcPath: '/workflow/travelEdit/index',
    appPath: '',
    title: '出差申请',
    description: '出差行程与审批',
    icon: 'i-carbon-plane',
    color: '#7c3aed',
    status: 'todo'
  }
];

export function getWorkflowFormConfigs() {
  return workflowFormConfigs;
}

export function getAvailableWorkflowFormConfigs() {
  return workflowFormConfigs.filter(item => item.status !== 'todo' && item.appPath);
}

function normalizeFormPath(path?: string) {
  return String(path || '')
    .split('?')[0]
    .replace(/\/+$/, '')
    .toLowerCase();
}

export function resolveWorkflowFormConfig(formPath?: string) {
  const normalized = normalizeFormPath(formPath);
  return workflowFormConfigs.find(item => normalizeFormPath(item.pcPath) === normalized);
}

export function isLeaveWorkflowForm(formPath?: string) {
  return resolveWorkflowFormConfig(formPath)?.appPath === '/pages/apply/leave-form';
}

export function buildWorkflowFormUrl(route: WorkflowFormRoute) {
  const config = resolveWorkflowFormConfig(route.formPath);
  if (!config?.appPath) {
    return '';
  }
  return appendQuery(config.appPath, {
    id: route.businessId,
    instanceId: route.instanceId,
    taskId: route.taskId,
    type: route.type,
    formCustom: route.formCustom,
    formPath: route.formPath
  });
}

export function navigateToWorkflowForm(route: WorkflowFormRoute) {
  const url = buildWorkflowFormUrl(route);
  if (!url) {
    toast('该业务表单暂未适配移动端');
    return false;
  }
  uni.navigateTo({ url });
  return true;
}

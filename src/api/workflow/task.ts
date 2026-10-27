import type { PageResult } from '@/http/types';
import { http } from '@/http/http';

export interface TaskQuery {
  pageNum?: number;
  pageSize?: number;
  nodeName?: string;
  flowCode?: string;
  flowName?: string;
  createByIds?: Array<string | number>;
  [key: string]: any;
}

export interface FlowTaskVO {
  id: string | number;
  createTime?: string;
  updateTime?: string;
  instanceId?: string | number;
  flowName?: string;
  businessId?: string;
  nodeCode?: string;
  nodeName?: string;
  nodeRatio?: string | number;
  flowCode?: string;
  flowStatus?: string;
  flowStatusName?: string;
  formCustom?: string;
  formPath?: string;
  categoryName?: string;
  assigneeNames?: string;
  createByName?: string;
  businessCode?: string;
  businessTitle?: string;
  message?: string;
  approver?: string;
  approverName?: string;
  ext?: string;
  fileId?: string;
  skipType?: string;
  buttonList?: any[];
  copyList?: any[];
  varList?: Record<string, any>;
  applyNode?: boolean;
  [key: string]: any;
}

export interface BackTaskNode {
  id?: string | number;
  nodeCode: string;
  nodeName: string;
  nodeType?: string;
  [key: string]: any;
}

export interface FlowCopyVO {
  userId: string | number;
  nickName?: string;
  userName?: string;
  [key: string]: any;
}

export interface FlowNextNodeVO {
  nodeCode: string;
  nodeName: string;
  permissionFlag?: string | Array<string | number>;
  [key: string]: any;
}

export interface CompleteTaskBo {
  taskId: string | number;
  message?: string;
  variables?: Record<string, any>;
  assigneeMap?: Record<string, any>;
  messageType?: string[];
  notice?: string;
  fileId?: string;
  flowCopyList?: FlowCopyVO[];
}

export interface BackProcessBo {
  taskId: string | number;
  nodeCode?: string;
  message?: string;
  variables?: Record<string, any>;
  messageType?: string[];
  notice?: string;
  fileId?: string;
}

export interface TerminationTaskBo {
  taskId: string | number;
  comment?: string;
}

export interface UrgeTaskBo {
  taskIdList: Array<string | number>;
  messageType?: string[];
  message: string;
}

export interface StartProcessBo {
  businessId: string | number;
  flowCode: string;
  handler?: string;
  variables?: Record<string, any>;
  bizExt?: Record<string, any>;
}

export interface FlowNextNodeBo {
  taskId: string | number;
  variables?: Record<string, any>;
}

export const pageByTaskWait = (query: TaskQuery) =>
  http.get<PageResult<FlowTaskVO>>('/workflow/task/pageByTaskWait', query);
export const pageByTaskFinish = (query: TaskQuery) =>
  http.get<PageResult<FlowTaskVO>>('/workflow/task/pageByTaskFinish', query);
export const pageByTaskCopy = (query: TaskQuery) =>
  http.get<PageResult<FlowTaskVO>>('/workflow/task/pageByTaskCopy', query);
export const getTask = (taskId: string | number) => http.get<FlowTaskVO>(`/workflow/task/getTask/${taskId}`);
export const startWorkFlow = (data: StartProcessBo) => http.post<any>('/workflow/task/startWorkFlow', data);
export const completeTask = (data: CompleteTaskBo) => http.post<void>('/workflow/task/completeTask', data);
export const backProcess = (data: BackProcessBo) => http.post<void>('/workflow/task/backProcess', data);
export const terminationTask = (data: TerminationTaskBo) => http.post<boolean>('/workflow/task/terminationTask', data);
export const urgeTask = (data: UrgeTaskBo) => http.post<void>('/workflow/task/urgeTask', data);
export const getNextNodeList = (data: FlowNextNodeBo) =>
  http.post<FlowNextNodeVO[]>('/workflow/task/getNextNodeList', data);
export const getBackTaskNode = (taskId: string | number, nodeCode: string) =>
  http.get<BackTaskNode[]>(`/workflow/task/getBackTaskNode/${taskId}/${nodeCode}`);

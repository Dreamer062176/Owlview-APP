import type { PageResult } from '@/http/types';
import { http } from '@/http/http';
import type { FlowTaskVO } from './task';

export interface FlowInstanceQuery {
  pageNum?: number;
  pageSize?: number;
  category?: string | number;
  nodeName?: string;
  flowCode?: string;
  flowName?: string;
  businessId?: string | number;
  [key: string]: any;
}

export interface FlowInstanceVO {
  id: string | number;
  definitionId?: string | number;
  flowName?: string;
  flowCode?: string;
  version?: string;
  businessId?: string | number;
  activityStatus?: number;
  createTime?: string;
  createBy?: string;
  flowStatus?: string;
  flowStatusName?: string;
  flowTaskList?: FlowTaskVO[];
  formCustom?: string;
  formPath?: string;
  businessCode?: string;
  businessTitle?: string;
  [key: string]: any;
}

export interface FlowHistoryResult {
  list: FlowTaskVO[];
  instanceId: string | number;
}

export const pageByCurrent = (query: FlowInstanceQuery) =>
  http.get<PageResult<FlowInstanceVO>>('/workflow/instance/pageByCurrent', query);
export const getInstanceInfo = (businessId: string | number) =>
  http.get<FlowInstanceVO>(`/workflow/instance/getInfo/${businessId}`);
export const flowHisTaskList = (ids: { businessId?: string | number; instanceId?: string | number }) =>
  http.get<FlowHistoryResult>('/workflow/instance/flowHisTaskList', ids);
export const cancelProcessApply = (data: { businessId: string | number; message?: string }) =>
  http.put<void>('/workflow/instance/cancelProcessApply', data);

import type { PageResult } from '@/http/types';
import { http } from '@/http/http';

export interface LeaveQuery {
  pageNum?: number;
  pageSize?: number;
  startLeaveDays?: number;
  endLeaveDays?: number;
  [key: string]: any;
}

export interface LeaveVO {
  id?: string | number;
  flowCode?: string;
  applyCode?: string;
  leaveType?: string;
  startDate?: string;
  endDate?: string;
  leaveDays?: number;
  remark?: string;
  status?: string;
  params?: Record<string, any>;
  [key: string]: any;
}

export type LeaveForm = LeaveVO;

export const listLeave = (query: LeaveQuery) => http.get<PageResult<LeaveVO>>('/workflow/leave/list', query);
export const getLeave = (id: string | number) => http.get<LeaveVO>(`/workflow/leave/${id}`);
export const addLeave = (data: LeaveForm) => http.post<LeaveVO>('/workflow/leave', data);
export const updateLeave = (data: LeaveForm) => http.put<LeaveVO>('/workflow/leave', data);
export const submitAndFlowStart = (data: LeaveForm) => http.post<LeaveVO>('/workflow/leave/submitAndFlowStart', data);
export const delLeave = (id: string | number | Array<string | number>) => http.delete<void>(`/workflow/leave/${id}`);

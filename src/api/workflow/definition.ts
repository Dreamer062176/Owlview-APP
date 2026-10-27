import type { PageResult } from '@/http/types';
import { http } from '@/http/http';

export interface FlowDefinitionVO {
  id: string | number;
  flowCode: string;
  flowName: string;
  isPublish: number;
  activityStatus: number;
  formPath?: string;
}

export const listDefinitions = (pageNum = 1, pageSize = 200) =>
  http.get<PageResult<FlowDefinitionVO>>('/workflow/definition/list', { pageNum, pageSize });

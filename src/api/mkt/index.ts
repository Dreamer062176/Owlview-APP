import { httpGet, httpPost } from '@/http/http';

export interface AppPageResult<T> {
  rows: T[];
  total: number;
}

export interface AppPlatformType {
  platformKey: string;
  name: string;
  aspectRatio: string;
  attachCart: boolean;
  cartLabel: string;
  officialPublish: boolean;
}

export interface AppQuotaSummary {
  availablePoints: number;
  frozenPoints: number;
  totalRecharged: number;
  totalConsumed: number;
}

export interface AppProductLink {
  platform: string;
  itemId: string;
  url: string;
}

export interface AppProduct {
  id: number;
  productType: 'goods' | 'group_deal';
  title: string;
  price?: number;
  coverUrl: string;
  sellingPoints: string;
  links: AppProductLink[];
}

export interface AppAiProject {
  id: number;
  title: string;
  productId?: number;
  coverUrl: string;
  factsJson?: string;
  updateTime: string;
}

export interface AppAiStepRun {
  id: number;
  stepKey: string;
  status: string;
  error?: string;
}

export interface AppAiScript {
  id: number;
  kind: string;
  angle: string;
  title: string;
  voice: string;
  status: string;
}

export interface AppAiGenTask {
  id: number;
  bizType: string;
  bizId: string;
  modelKey: string;
  status: string;
  outputUrl?: string;
  error?: string;
  createTime: string;
}

export interface AppAiModel {
  id: number;
  modelKey: string;
  name: string;
  capability: string;
}

export interface AppAiStudioDetail {
  project: AppAiProject;
  stepRuns: AppAiStepRun[];
  scripts: AppAiScript[];
  genTasks?: AppAiGenTask[];
}

export interface AppRenderJob {
  id: number;
  templateId: number;
  voiceMode: string;
  status: string;
  resultUrl?: string;
  error?: string;
  createTime: string;
}

export interface AppPublishJob {
  id: number;
  platform: string;
  status: string;
  cartStatus: string;
  cartJson?: string;
  error?: string;
  createTime: string;
}

export interface AppPublishSubmitResult {
  accepted: boolean;
  fallback?: 'export' | 'share';
  reason?: string;
  status: string;
  cartStatus: string;
}

export const getAppQuotaSummary = () => httpGet<AppQuotaSummary>('/mkt/quota/summary');
export const listAppPlatforms = () => httpGet<AppPlatformType[]>('/mkt/platform-types');
export const listAppProducts = (pageNum = 1, pageSize = 20) =>
  httpGet<AppPageResult<AppProduct>>('/mkt/product/list', { pageNum, pageSize });
export const createAppProduct = (data: Record<string, unknown>) => httpPost<number>('/mkt/product', data);
export const listAppAiProjects = (pageNum = 1, pageSize = 20) =>
  httpGet<AppPageResult<AppAiProject>>('/mkt/ai/projects', { pageNum, pageSize });
export const getAppAiStudio = (id: string | number) => httpGet<AppAiStudioDetail>(`/mkt/ai/projects/${id}`);
export const retryAppAiStep = (stepRunId: number) => httpPost<void>(`/mkt/ai/step-runs/${stepRunId}/retry`);
export const listAppPublishJobs = (pageNum = 1, pageSize = 20) =>
  httpGet<AppPageResult<AppPublishJob>>('/mkt/publish/list', { pageNum, pageSize });
export const createAppPublishJob = (data: Record<string, unknown>) => httpPost<number>('/mkt/publish', data);
export const submitAppPublishJob = (id: number) => httpPost<AppPublishSubmitResult>(`/mkt/publish/${id}/submit`);
export const retryAppPublishCart = (id: number) =>
  httpPost<{ attached: boolean; reason?: string }>(`/mkt/publish/${id}/attach-cart`);
export const markAppPublishDone = (id: number) => httpPost<void>(`/mkt/publish/${id}/mark-published`, { remark: 'APP分享发布' });

export interface AppTemplate {
  id: number;
  name: string;
  aspect: string;
  durationSec: number;
}

export const listAppTemplates = () => httpGet<AppTemplate[]>('/mkt/template/list');
export const submitAppTemplateRender = (data: Record<string, unknown>) =>
  httpPost<{ jobId: number; status: string; qrRiskWarning: string }>('/mkt/template/render', data);
export const pageAppRenderJobs = (pageNum = 1, pageSize = 10) =>
  httpGet<AppPageResult<AppRenderJob>>('/mkt/template/jobs', { pageNum, pageSize });
export const getAppAiOptions = () =>
  httpGet<{ videoModels: AppAiModel[]; textModels: AppAiModel[] }>('/mkt/ai/options');
export const renderAppAiScript = (scriptId: number, videoModel: string, promptOverride?: string) =>
  httpPost<number>(`/mkt/ai/scripts/${scriptId}/render`, { videoModel, promptOverride });
export const createAppAiProject = (data: Record<string, unknown>) => httpPost<number>('/mkt/ai/projects', data);
export const getAppBrandKit = () =>
  httpGet<{ logoUrl?: string; defaultEndText?: string; disclaimer?: string }>('/mkt/brand');
export const listAppTeamMembers = () =>
  httpGet<Array<{ id: number; userId: number; role: string; monthlyLimit?: number }>>('/mkt/team/members');
export const listAppPlatformAccounts = () =>
  httpGet<Array<{ id: number; platform: string; accountName: string; status: string }>>('/mkt/platform-accounts');

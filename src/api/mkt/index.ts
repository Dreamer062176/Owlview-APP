import { httpGet, httpPost, httpPut } from '@/http/http';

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
  productId?: number;
  status: string;
  cartStatus: string;
  cartJson?: string;
  payloadJson?: string;
  cartError?: string;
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
  httpGet<AppPageResult<AppProduct>>('/mkt/product/list', { pageNum, pageSize, status: 'active' });
export const getAppProductDetail = (id: number | string) => httpGet<AppProduct>(`/mkt/product/${id}`);
export const createAppProduct = (data: Record<string, unknown>) => httpPost<number>('/mkt/product', data);
export const updateAppProduct = (id: number | string, data: Record<string, unknown>) =>
  httpPut<void>(`/mkt/product/${id}`, data);
export const archiveAppProduct = (id: number | string) => httpPut<void>(`/mkt/product/${id}/archive`);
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
export const markAppPublishCartAttached = (id: number) =>
  httpPost<void>(`/mkt/publish/${id}/mark-cart-attached`, { remark: 'APP手动挂车' });
export const recordAppManualMetric = (
  id: number,
  data: { plays: number; completeRate?: number; cartClicks: number; gmvFen: number; remark?: string }
) => httpPost<Record<string, unknown>>(`/mkt/publish/${id}/metrics/manual`, data);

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
  httpGet<{
    videoModels: AppAiModel[];
    textModels: AppAiModel[];
    angles?: Array<{ key: string; name: string }>;
  }>('/mkt/ai/options');
export const quoteAppAi = (data: {
  textModel?: string;
  videoModel?: string;
  angleCount?: number;
  hasRefVideo?: boolean;
}) => httpPost<{ scriptPoints: number; videoPointsPerScript: number; totalEstimatedPoints: number }>('/mkt/ai/quote', data);
export const updateAppAiScript = (scriptId: number, data: { voice?: string; promptEdit?: string }) =>
  httpPut<void>(`/mkt/ai/scripts/${scriptId}`, data);
export const renderAppAiScript = (scriptId: number, videoModel: string, promptOverride?: string) =>
  httpPost<number>(`/mkt/ai/scripts/${scriptId}/render`, { videoModel, promptOverride });
export const createAppAiProject = (data: Record<string, unknown>) => httpPost<number>('/mkt/ai/projects', data);
export const getAppBrandKit = () =>
  httpGet<{ logoUrl?: string; defaultEndText?: string; disclaimer?: string }>('/mkt/brand');
export const listAppTeamMembers = () =>
  httpGet<Array<{ id: number; userId: number; role: string; monthlyLimit?: number }>>('/mkt/team/members');
export const createAppTeamInvite = (role: string, maxUses = 10) =>
  httpPost<{ code: string; role: string; expireTime: string }>('/mkt/team/invite', { role, maxUses });
export const joinAppTeamByCode = (code: string) => httpPost<void>('/mkt/team/join', { code });
export const updateAppTeamMemberLimit = (id: number, monthlyLimit: number | null) =>
  httpPut<void>(`/mkt/team/members/${id}/limit`, { monthlyLimit });
export const listAppPlatformAccounts = () =>
  httpGet<Array<{ id: number; platform: string; accountName: string; status: string }>>('/mkt/platform-accounts');

// 支付套餐与订单
export interface AppPayProduct {
  id: number;
  name: string;
  points: number;
  bonusPoints: number;
  priceFen: number;
}
export interface AppPayOrder {
  id: number;
  orderNo: string;
  points: number;
  amountFen: number;
  provider: string;
  status: string;
  createTime: string;
}
export const listAppPayProducts = () => httpGet<AppPayProduct[]>('/mkt/pay/products');
export const createAppPayOrder = (payProductId: number, provider = 'wechat') =>
  httpPost<AppPayOrder>('/mkt/pay/order', { payProductId, provider });
export const pageAppMyPayOrders = (pageNum = 1, pageSize = 20) =>
  httpGet<AppPageResult<AppPayOrder>>('/mkt/pay/orders', { pageNum, pageSize });

// 免登录看稿分享
export const createAppShareReview = (data: {
  title: string;
  kind: string;
  mediaUrl?: string;
  scriptText?: string;
  expireDays?: number;
}) => httpPost<{ token: string; sharePath: string; expireAt: string }>('/mkt/share/create', data);

// 平台文案与合规扫描
export interface AppComplianceHit {
  type: string;
  word: string;
  reason: string;
}
export interface AppCopyResult {
  platform: string;
  title: string;
  body: string;
  hashtags: string;
  voiceover: string;
  flags: AppComplianceHit[];
}
export const generateAppCopy = (data: { productId?: number; platform: string; hint?: string }) =>
  httpPost<AppCopyResult>('/mkt/copy/generate', data);
export const scanAppCopyText = (platform: string, content: string) =>
  httpPost<AppComplianceHit[]>('/mkt/copy/scan', { platform, content });
export const saveAppCopy = (data: Record<string, unknown>) => httpPost<Record<string, unknown>>('/mkt/copy', data);

// 工具箱
export interface AppTool {
  id: number;
  toolKey: string;
  name: string;
  capability: string;
  description: string;
}
export interface AppGenAsset {
  id: number;
  toolKey: string;
  modelKey: string;
  prompt: string;
  resultUrl: string;
  status: string;
  createTime: string;
}
export const listAppTools = () => httpGet<AppTool[]>('/mkt/tool/list');
export const generateAppToolAsset = (data: { toolKey: string; prompt: string; refImageUrl?: string }) =>
  httpPost<AppGenAsset>('/mkt/tool/generate', data);
export const pageAppToolRecords = (pageNum = 1, pageSize = 20) =>
  httpGet<AppPageResult<AppGenAsset>>('/mkt/tool/records', { pageNum, pageSize });

// 作品库
export interface AppAsset {
  id: number;
  kind: string;
  source: string;
  url: string;
  extraJson?: string;
  createTime: string;
}
export const pageAppAssets = (pageNum = 1, pageSize = 30, kind?: string) =>
  httpGet<AppPageResult<AppAsset>>('/mkt/asset/list', { pageNum, pageSize, kind });

// 数据看板
export interface AppDashboardOverview {
  aiProjectCount: number;
  renderJobCount: number;
  totalPublishCount: number;
  publishedCount: number;
  cartAttachedCount: number;
  availablePoints: number;
  totalConsumedPoints: number;
  totalPlays: number;
  totalCartClicks: number;
  totalGmvFen: number;
  insightsAvailable: boolean;
  insightsReason: string;
}
export const getAppDashboardOverview = () => httpGet<AppDashboardOverview>('/mkt/dashboard');

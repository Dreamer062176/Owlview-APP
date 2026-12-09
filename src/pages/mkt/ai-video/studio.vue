<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-12 pt-3 space-y-3">
    <!-- 顶部项目卡：平台、视频模型、关联挂车 ID 提示 -->
    <wd-card :title="detail?.project.title || '成片工作台'">
      <view class="space-y-2.5">
        <view class="overflow-hidden rounded-xl border border-[#f0f0f0] bg-white">
          <wd-select-picker
            v-if="platforms.length > 0"
            v-model="selectedPlatform"
            type="radio"
            label="投放平台"
            :columns="platforms"
            value-key="platformKey"
            label-key="name"
            align-right
            filterable
            placeholder="请选择投放平台"
          />
          <wd-select-picker
            v-if="videoModels.length > 0"
            v-model="selectedVideoModel"
            type="radio"
            label="视频模型"
            :columns="videoModels"
            value-key="modelKey"
            label-key="name"
            align-right
            placeholder="请选择视频模型"
          />
        </view>

        <view v-if="matchedCartItemId" class="rounded-lg bg-[#f6ffed] px-3 py-1.5 text-xs text-[#389e0d]">
          已自动关联挂车 item_id：{{ matchedCartItemId }}
        </view>
        <view v-else class="rounded-lg bg-[#fffbe6] px-3 py-1.5 text-xs text-[#ad6800]">
          当前平台未绑定商品 item_id，发布时可先存相册/导出，后续在商品库补填
        </view>
      </view>
      <template #footer>
        <view class="flex flex-wrap justify-end gap-2">
          <wd-button size="small" plain @click="loadDetail">刷新</wd-button>
          <wd-button
            v-if="detail && detail.scripts.length > 1"
            size="small"
            type="warning"
            plain
            :loading="batchRendering"
            @click="handleBatchRenderAll"
          >
            一键全部出片
          </wd-button>
          <wd-button size="small" type="primary" :loading="publishing" @click="handleQuickPublish()">
            直发并挂小黄车
          </wd-button>
        </view>
      </template>
    </wd-card>

    <!-- 四环节可视化进度条（全中文） -->
    <wd-card title="AI 四环节进度">
      <view class="space-y-2">
        <view
          v-for="step in detail?.stepRuns ?? []"
          :key="step.id"
          class="flex items-center justify-between border-b border-[#f5f5f5] pb-2 text-xs last:border-b-0 last:pb-0"
        >
          <view>
            <text class="font-medium text-[#141414]">{{ STEP_LABEL_MAP[step.stepKey] ?? step.stepKey }}</text>
            <view v-if="step.error" class="mt-0.5 text-[11px] text-[#ff4d4f]">{{ step.error }}</view>
          </view>
          <view class="flex items-center gap-2">
            <wd-tag
              :type="step.status === 'succeeded' ? 'success' : step.status === 'failed' ? 'danger' : step.status === 'skipped' ? 'default' : 'primary'"
              plain
            >
              {{ TASK_STATUS_LABEL[step.status] ?? step.status }}
            </wd-tag>
            <wd-button v-if="step.status === 'failed'" size="small" plain @click="handleRetry(step.id)">重试</wd-button>
          </view>
        </view>
        <view v-if="(detail?.stepRuns ?? []).length === 0" class="py-3 text-center text-xs text-[#8c8c8c]">
          任务准备中...
        </view>
      </view>
    </wd-card>

    <!-- 内容分栏切换：脚本与成片 / 商品事实卡 -->
    <view class="mx-3 flex rounded-xl bg-white p-1 shadow-xs">
      <view
        class="flex-1 rounded-lg py-2 text-center text-xs font-semibold"
        :class="activeTab === 'scripts' ? 'bg-[#1677ff] text-white' : 'text-[#595959]'"
        @click="activeTab = 'scripts'"
      >
        脚本与成片（{{ detail?.scripts.length ?? 0 }}）
      </view>
      <view
        class="flex-1 rounded-lg py-2 text-center text-xs font-semibold"
        :class="activeTab === 'facts' ? 'bg-[#1677ff] text-white' : 'text-[#595959]'"
        @click="activeTab = 'facts'"
      >
        商品事实卡
      </view>
    </view>

    <!-- Tab 1：脚本与视频成片 -->
    <view v-if="activeTab === 'scripts'" class="mx-3 space-y-3">
      <view
        v-for="script in detail?.scripts ?? []"
        :key="script.id"
        class="space-y-2.5 rounded-xl border border-[#f0f0f0] bg-white p-3.5 text-xs shadow-xs"
      >
        <view class="flex items-center justify-between gap-2">
          <view class="flex items-center gap-1.5 min-w-0">
            <wd-tag type="primary" plain>{{ script.kind === 'follow' ? '跟拍' : script.angle || '创意' }}</wd-tag>
            <text class="truncate font-semibold text-[#141414]">{{ script.title || `脚本 #${script.id}` }}</text>
          </view>
          <wd-button
            type="primary"
            size="small"
            :loading="renderingScriptId === script.id"
            @click="handleRenderScript(script)"
          >
            出片 ({{ videoPointsPerScript }}点)
          </wd-button>
        </view>

        <view class="rounded-lg bg-[#fafafa] p-2.5 leading-5 text-[#434343]">
          <view class="mb-1 flex items-center justify-between text-[11px] text-[#8c8c8c]">
            <text>口播旁白</text>
            <text class="text-[#1677ff]" @click="openEditScript(script)">编辑旁白</text>
          </view>
          <view>{{ script.voice || '暂无口播稿' }}</view>
        </view>

        <!-- 成片渲染状态与深色竖版预览 -->
        <view v-if="latestTaskForScript(script.id)" class="space-y-2 rounded-xl bg-[#141414] p-3 text-white">
          <view class="flex items-center justify-between text-xs">
            <text class="text-white/75">出片任务 #{{ latestTaskForScript(script.id)?.id }}</text>
            <wd-tag
              :type="latestTaskForScript(script.id)?.status === 'succeeded' ? 'success' : latestTaskForScript(script.id)?.status === 'failed' ? 'danger' : 'primary'"
              plain
            >
              {{ TASK_STATUS_LABEL[latestTaskForScript(script.id)?.status ?? ''] ?? latestTaskForScript(script.id)?.status }}
            </wd-tag>
          </view>
          <view v-if="latestTaskForScript(script.id)?.error" class="text-xs text-[#ff7875]">
            {{ latestTaskForScript(script.id)?.error }}
          </view>
          <template v-if="latestTaskForScript(script.id)?.outputUrl">
            <video
              :src="resolveMediaUrl(latestTaskForScript(script.id)?.outputUrl)"
              controls
              class="h-64 w-full rounded-lg bg-black"
            />
            <view class="grid grid-cols-3 gap-1.5 pt-1">
              <wd-button
                size="small"
                plain
                block
                @click="saveVideoToAlbumOrDownload(latestTaskForScript(script.id)?.outputUrl)"
              >
                存相册
              </wd-button>
              <wd-button
                size="small"
                plain
                block
                @click="handleShareReview(latestTaskForScript(script.id)?.outputUrl, script.title, script.voice)"
              >
                分享看稿
              </wd-button>
              <wd-button
                type="primary"
                size="small"
                block
                :loading="publishing"
                @click="handleQuickPublish(latestTaskForScript(script.id)?.outputUrl, script.title, script.voice)"
              >
                直发挂车
              </wd-button>
            </view>
          </template>
        </view>
      </view>

      <view v-if="(detail?.scripts ?? []).length === 0" class="rounded-xl bg-white py-10 text-center text-xs text-[#8c8c8c]">
        AI 正在分析商品事实并生成口播脚本（约 15–30 秒）...
      </view>
    </view>

    <!-- Tab 2：结构化商品事实卡（告别原始 JSON） -->
    <view v-else class="mx-3">
      <wd-card title="结构化商品事实卡">
        <view v-if="factsCard && !factsCard.rawFallback" class="space-y-3 text-xs">
          <view v-if="factsCard.productName">
            <view class="text-[#8c8c8c]">商品名称</view>
            <view class="mt-0.5 font-medium text-[#141414]">{{ factsCard.productName }}</view>
          </view>
          <view v-if="factsCard.targetAudience">
            <view class="text-[#8c8c8c]">目标人群</view>
            <view class="mt-0.5 text-[#262626]">{{ factsCard.targetAudience }}</view>
          </view>
          <view v-if="factsCard.sellingPoints.length > 0">
            <view class="text-[#8c8c8c]">核心卖点</view>
            <view class="mt-1 flex flex-wrap gap-1.5">
              <wd-tag v-for="(sp, i) in factsCard.sellingPoints" :key="i" type="success" plain>{{ sp }}</wd-tag>
            </view>
          </view>
          <view v-if="factsCard.painPoints.length > 0">
            <view class="text-[#8c8c8c]">用户痛点</view>
            <view class="mt-1 flex flex-wrap gap-1.5">
              <wd-tag v-for="(pp, i) in factsCard.painPoints" :key="i" type="warning" plain>{{ pp }}</wd-tag>
            </view>
          </view>
          <view v-if="factsCard.cta">
            <view class="text-[#8c8c8c]">行动号召（CTA）</view>
            <view class="mt-0.5 text-[#1677ff]">{{ factsCard.cta }}</view>
          </view>
          <view v-if="factsCard.prohibitedWords.length > 0">
            <view class="text-[#8c8c8c]">违禁 / 避坑词</view>
            <view class="mt-1 flex flex-wrap gap-1.5">
              <wd-tag v-for="(pw, i) in factsCard.prohibitedWords" :key="i" type="danger" plain>{{ pw }}</wd-tag>
            </view>
          </view>
        </view>
        <view v-else-if="factsCard?.rawFallback" class="break-all text-xs text-[#595959]">
          {{ factsCard.rawFallback }}
        </view>
        <view v-else class="py-6 text-center text-xs text-[#8c8c8c]">尚未生成商品事实卡</view>
      </wd-card>
    </view>

    <!-- 半屏编辑脚本旁白与出片提示词弹层 -->
    <wd-popup v-model="editScriptVisible" position="bottom" round custom-style="padding: 16px;">
      <view class="space-y-3 pb-4">
        <view class="text-base font-semibold text-[#141414]">编辑口播旁白与出片提示词</view>
        <wd-textarea v-model="editingVoice" placeholder="请输入修改后的口播旁白" :maxlength="1000" show-word-limit />
        <wd-textarea v-model="editingPrompt" placeholder="手改出片提示词（选填，留空沿用默认分镜）" :maxlength="500" />
        <view class="grid grid-cols-2 gap-2">
          <wd-button plain block @click="editScriptVisible = false">取消</wd-button>
          <wd-button type="primary" block :loading="savingScript" @click="handleSaveScript">保存修改</wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '成片工作台' } });
import { onHide, onLoad, onShow, onUnload } from '@dcloudio/uni-app';
import { computed, ref, watch } from 'vue';
import {
  createAppPublishJob,
  createAppShareReview,
  getAppAiOptions,
  getAppAiStudio,
  getAppProductDetail,
  listAppPlatforms,
  quoteAppAi,
  renderAppAiScript,
  retryAppAiStep,
  submitAppPublishJob,
  updateAppAiScript,
  type AppAiGenTask,
  type AppAiModel,
  type AppAiScript,
  type AppAiStudioDetail,
  type AppPlatformType,
  type AppProduct
} from '@/api/mkt';
import {
  parseFactsCard,
  resolveMediaUrl,
  saveVideoToAlbumOrDownload,
  STEP_LABEL_MAP,
  TASK_STATUS_LABEL
} from '@/utils/mkt-helpers';

const projectId = ref('');
const activeTab = ref<'scripts' | 'facts'>('scripts');
const detail = ref<AppAiStudioDetail | null>(null);
const linkedProduct = ref<AppProduct | null>(null);
const platforms = ref<AppPlatformType[]>([]);
const selectedPlatform = ref('');
const videoModels = ref<AppAiModel[]>([]);
const selectedVideoModel = ref('');
const renderingScriptId = ref<number | null>(null);
const batchRendering = ref(false);
const publishing = ref(false);
const editScriptVisible = ref(false);
const editingScriptId = ref<number | null>(null);
const editingVoice = ref('');
const editingPrompt = ref('');
const savingScript = ref(false);
const videoPointsPerScript = ref(20);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const refreshVideoQuote = async () => {
  try {
    const q = await quoteAppAi({ videoModel: selectedVideoModel.value || undefined, angleCount: 1 });
    if (q?.videoPointsPerScript) videoPointsPerScript.value = q.videoPointsPerScript;
  } catch {
    // ignore
  }
};

watch(selectedVideoModel, () => {
  void refreshVideoQuote();
});

const factsCard = computed(() => parseFactsCard(detail.value?.project.factsJson));

const matchedCartItemId = computed(() => {
  const links = linkedProduct.value?.links ?? [];
  const exact = links.find((l) => l.platform === selectedPlatform.value && l.itemId);
  return exact?.itemId || '';
});

const latestTaskForScript = (scriptId: number): AppAiGenTask | undefined => {
  return (detail.value?.genTasks ?? []).find((t) => String(t.bizId) === String(scriptId));
};

const stopPolling = () => {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

const syncPolling = () => {
  const stepActive = (detail.value?.stepRuns ?? []).some((s) => s.status === 'pending' || s.status === 'running');
  const taskActive = (detail.value?.genTasks ?? []).some((t) =>
    ['pending', 'queued', 'running', 'submitted', 'polling'].includes(t.status)
  );
  if (stepActive || taskActive) {
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        void loadDetail();
      }, 4000);
    }
  } else {
    stopPolling();
  }
};

const loadDetail = async () => {
  if (!projectId.value) return;
  detail.value = await getAppAiStudio(projectId.value);
  const pid = detail.value?.project.productId;
  if (pid && (!linkedProduct.value || linkedProduct.value.id !== pid)) {
    linkedProduct.value = await getAppProductDetail(pid).catch(() => null);
  }
  syncPolling();
};

const loadOptions = async () => {
  try {
    const [plts, opts] = await Promise.all([listAppPlatforms(), getAppAiOptions().catch(() => null)]);
    platforms.value = plts ?? [];
    if (!selectedPlatform.value && platforms.value.length > 0) selectedPlatform.value = platforms.value[0].platformKey;
    videoModels.value = opts?.videoModels ?? [];
    if (!selectedVideoModel.value && videoModels.value.length > 0) selectedVideoModel.value = videoModels.value[0].modelKey;
  } catch {
    platforms.value = [];
  }
};

const handleRetry = async (stepRunId: number) => {
  await retryAppAiStep(stepRunId);
  uni.showToast({ title: '已触发单环节重试', icon: 'success' });
  await loadDetail();
};

const handleRenderScript = async (script: AppAiScript) => {
  if (!selectedVideoModel.value) {
    uni.showToast({ title: '请先在 Web 后台启用视频模型', icon: 'none' });
    return;
  }
  renderingScriptId.value = script.id;
  try {
    await renderAppAiScript(script.id, selectedVideoModel.value);
    uni.showToast({ title: '已提交 AI 出片任务（约 1–3 分钟）', icon: 'success' });
    await loadDetail();
  } finally {
    renderingScriptId.value = null;
  }
};

const openEditScript = (script: AppAiScript) => {
  editingScriptId.value = script.id;
  editingVoice.value = script.voice || '';
  editingPrompt.value = '';
  editScriptVisible.value = true;
};

const handleSaveScript = async () => {
  if (!editingScriptId.value) return;
  savingScript.value = true;
  try {
    await updateAppAiScript(editingScriptId.value, {
      voice: editingVoice.value,
      promptEdit: editingPrompt.value.trim() || undefined
    });
    uni.showToast({ title: '脚本修改已保存', icon: 'success' });
    editScriptVisible.value = false;
    await loadDetail();
  } finally {
    savingScript.value = false;
  }
};

const handleBatchRenderAll = async () => {
  if (!selectedVideoModel.value) {
    uni.showToast({ title: '请先选择视频模型', icon: 'none' });
    return;
  }
  const scripts = detail.value?.scripts ?? [];
  const pending = scripts.filter((s) => {
    const t = latestTaskForScript(s.id);
    return !t || !['pending', 'queued', 'running', 'submitted', 'polling', 'succeeded'].includes(t.status);
  });
  if (pending.length === 0) {
    uni.showToast({ title: '所有脚本均已出片或渲染中', icon: 'none' });
    return;
  }
  const totalPts = pending.length * videoPointsPerScript.value;
  const confirmed = await new Promise<boolean>((resolve) => {
    uni.showModal({
      title: '批量出片确认',
      content: `共 ${pending.length} 条脚本，预计冻结 ${totalPts} 额度点（失败自动退点），是否继续？`,
      success: (res) => resolve(Boolean(res.confirm)),
      fail: () => resolve(false)
    });
  });
  if (!confirmed) return;
  batchRendering.value = true;
  try {
    for (const s of pending) {
      await renderAppAiScript(s.id, selectedVideoModel.value);
    }
    uni.showToast({ title: `已批量提交 ${pending.length} 条出片`, icon: 'success' });
    await loadDetail();
  } finally {
    batchRendering.value = false;
  }
};

const handleShareReview = async (videoUrl?: string, customTitle?: string, voice?: string) => {
  const res = await createAppShareReview({
    title: customTitle || detail.value?.project.title || 'AI 成片审稿',
    kind: 'video',
    mediaUrl: resolveMediaUrl(videoUrl),
    scriptText: voice || '',
    expireDays: 7
  });
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
  const shareUrl = `${origin}${res.sharePath}`;
  uni.setClipboardData({
    data: shareUrl,
    success: () => uni.showToast({ title: '已复制 7 天免登录看稿链接', icon: 'success' })
  });
};

const handleQuickPublish = async (videoUrl?: string, customTitle?: string, customBody?: string) => {
  if (!selectedPlatform.value) {
    uni.showToast({ title: '后台暂无已启用投放平台', icon: 'none' });
    return;
  }
  publishing.value = true;
  try {
    const finalVideoUrl = videoUrl || (detail.value?.genTasks ?? []).find((t) => t.outputUrl)?.outputUrl || '';
    const cartItemIds = matchedCartItemId.value ? [matchedCartItemId.value] : [];
    const jobId = await createAppPublishJob({
      platform: selectedPlatform.value,
      assetId: 0,
      productId: detail.value?.project.productId,
      cartItemIds,
      title: customTitle || detail.value?.project.title || '',
      body: customBody || (detail.value?.scripts ?? [])[0]?.voice || '',
      videoUrl: finalVideoUrl
    });
    const res = await submitAppPublishJob(jobId);
    if (!res.accepted) {
      uni.showToast({ title: `${res.reason || '官方接口申请中'}，已转存相册/分享降级`, icon: 'none' });
    } else {
      uni.showToast({ title: '已提交官方直发审核', icon: 'success' });
    }
    uni.switchTab({ url: '/pages/mkt/publish/index' });
  } finally {
    publishing.value = false;
  }
};

onLoad((query) => {
  projectId.value = String(query?.id ?? '');
  void Promise.all([loadDetail(), loadOptions()]);
});

onShow(() => {
  if (projectId.value) {
    void loadDetail();
  }
});

onHide(stopPolling);
onUnload(stopPolling);
</script>

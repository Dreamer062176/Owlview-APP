<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-10 pt-3 space-y-3">
    <wd-card :title="detail?.project.title || '成片工作台'">
      <view class="space-y-3">
        <view v-if="platforms.length > 0" class="flex flex-wrap gap-1.5">
          <wd-tag
            v-for="plt in platforms"
            :key="plt.platformKey"
            :type="selectedPlatform === plt.platformKey ? 'primary' : 'default'"
            :plain="selectedPlatform !== plt.platformKey"
            round
            @click="selectedPlatform = plt.platformKey"
          >
            {{ plt.name }}
          </wd-tag>
        </view>
        <view v-if="videoModels.length > 0" class="space-y-1.5 border-t border-[#f0f0f0] pt-2">
          <view class="text-xs text-[#8c8c8c]">选择视频模型：</view>
          <view class="flex flex-wrap gap-1.5">
            <wd-tag
              v-for="m in videoModels"
              :key="m.modelKey"
              :type="selectedVideoModel === m.modelKey ? 'primary' : 'default'"
              :plain="selectedVideoModel !== m.modelKey"
              round
              @click="selectedVideoModel = m.modelKey"
            >
              {{ m.name }}
            </wd-tag>
          </view>
        </view>
      </view>
      <template #footer>
        <view class="flex justify-end gap-2">
          <wd-button size="small" plain @click="loadDetail">刷新状态</wd-button>
          <wd-button size="small" type="primary" @click="handleQuickPublish()">直发并挂小黄车</wd-button>
        </view>
      </template>
    </wd-card>

    <wd-cell-group border>
      <wd-cell title="1. 四环节流水线状态" :value="openSection === 'steps' ? '收起' : '展开'" is-link clickable @click="openSection = openSection === 'steps' ? '' : 'steps'" />
      <view v-if="openSection === 'steps'" class="bg-white px-4 py-2 space-y-2">
        <view v-for="step in detail?.stepRuns ?? []" :key="step.id" class="flex items-center justify-between border-b border-[#f5f5f5] pb-2 text-xs">
          <text>{{ step.stepKey }}</text>
          <view class="flex items-center gap-2">
            <wd-tag :type="step.status === 'succeeded' ? 'success' : step.status === 'failed' ? 'danger' : 'primary'" plain>
              {{ step.status }}
            </wd-tag>
            <wd-button v-if="step.status === 'failed'" size="small" plain @click="handleRetry(step.id)">重试</wd-button>
          </view>
        </view>
      </view>

      <wd-cell title="2. 商品事实卡" :value="openSection === 'facts' ? '收起' : '展开'" is-link clickable @click="openSection = openSection === 'facts' ? '' : 'facts'" />
      <view v-if="openSection === 'facts'" class="break-all bg-white px-4 py-3 text-xs text-[#595959]">
        {{ detail?.project.factsJson || '尚未生成事实卡' }}
      </view>

      <wd-cell
        :title="`3. 脚本与 AI 生成视频（${detail?.scripts.length ?? 0} 条）`"
        :value="openSection === 'scripts' ? '收起' : '展开'"
        is-link
        clickable
        @click="openSection = openSection === 'scripts' ? '' : 'scripts'"
      />
      <view v-if="openSection === 'scripts'" class="bg-[#fafafa] p-3 space-y-3">
        <view v-for="script in detail?.scripts ?? []" :key="script.id" class="space-y-2 rounded-xl border border-[#f0f0f0] bg-white p-3 text-xs">
          <view class="flex items-center justify-between gap-2">
            <text class="font-semibold text-[#141414]">{{ script.title || script.angle }}</text>
            <wd-button type="primary" size="small" :loading="renderingScriptId === script.id" @click="handleRenderScript(script)">
              生成视频
            </wd-button>
          </view>
          <view class="text-[#595959]">{{ script.voice }}</view>

          <view v-if="latestTaskForScript(script.id)" class="space-y-2 rounded-lg bg-[#fafafa] p-2.5">
            <view class="flex items-center justify-between text-xs">
              <text class="text-[#8c8c8c]">出片任务 #{{ latestTaskForScript(script.id)?.id }}</text>
              <wd-tag type="primary" plain>{{ latestTaskForScript(script.id)?.status }}</wd-tag>
            </view>
            <view v-if="latestTaskForScript(script.id)?.error" class="text-xs text-[#ff4d4f]">
              {{ latestTaskForScript(script.id)?.error }}
            </view>
            <template v-if="latestTaskForScript(script.id)?.outputUrl">
              <video :src="resolveMediaUrl(latestTaskForScript(script.id)?.outputUrl)" controls class="h-44 w-full rounded bg-black" />
              <wd-button
                type="primary"
                size="small"
                plain
                block
                @click="handleQuickPublish(latestTaskForScript(script.id)?.outputUrl, script.title)"
              >
                带此成片直发挂车
              </wd-button>
            </template>
          </view>
        </view>
        <view v-if="(detail?.scripts ?? []).length === 0" class="py-6 text-center text-xs text-[#8c8c8c]">等待四环节生成脚本</view>
      </view>
    </wd-cell-group>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '成片工作台' } });
import { onHide, onLoad, onUnload } from '@dcloudio/uni-app';
import { ref } from 'vue';
import {
  createAppPublishJob,
  getAppAiOptions,
  getAppAiStudio,
  listAppPlatforms,
  renderAppAiScript,
  retryAppAiStep,
  submitAppPublishJob,
  type AppAiGenTask,
  type AppAiModel,
  type AppAiScript,
  type AppAiStudioDetail,
  type AppPlatformType
} from '@/api/mkt';

const projectId = ref('');
const openSection = ref<'steps' | 'facts' | 'scripts' | ''>('scripts');
const detail = ref<AppAiStudioDetail | null>(null);
const platforms = ref<AppPlatformType[]>([]);
const selectedPlatform = ref('');
const videoModels = ref<AppAiModel[]>([]);
const selectedVideoModel = ref('');
const renderingScriptId = ref<number | null>(null);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const resolveMediaUrl = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const prefix = import.meta.env.VITE_APP_PROXY_ENABLE === 'true' ? import.meta.env.VITE_APP_PROXY_PREFIX || '' : import.meta.env.VITE_SERVER_BASEURL || '';
  return `${prefix}${url.startsWith('/') ? url : `/${url}`}`;
};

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
    ['pending', 'running', 'submitted', 'polling'].includes(t.status)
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
  uni.showToast({ title: '已触发重试', icon: 'success' });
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
    uni.showToast({ title: '已提交 AI 生成视频任务', icon: 'success' });
    await loadDetail();
  } finally {
    renderingScriptId.value = null;
  }
};

const handleQuickPublish = async (videoUrl?: string, customTitle?: string) => {
  if (!selectedPlatform.value) {
    uni.showToast({ title: '后台暂无已启用投放平台', icon: 'none' });
    return;
  }
  const finalVideoUrl = videoUrl || (detail.value?.genTasks ?? []).find((t) => t.outputUrl)?.outputUrl || '';
  const jobId = await createAppPublishJob({
    platform: selectedPlatform.value,
    assetId: 1,
    productId: detail.value?.project.productId,
    cartItemIds: [],
    title: customTitle || detail.value?.project.title || '',
    videoUrl: finalVideoUrl
  });
  const res = await submitAppPublishJob(jobId);
  if (!res.accepted) {
    uni.showToast({ title: `${res.reason || '官方接口申请中'}，已转分享/导出`, icon: 'none' });
  }
  uni.switchTab({ url: '/pages/mkt/publish/index' });
};

onLoad((query) => {
  projectId.value = String(query?.id ?? '');
  void Promise.all([loadDetail(), loadOptions()]);
});

onHide(stopPolling);
onUnload(stopPolling);
</script>

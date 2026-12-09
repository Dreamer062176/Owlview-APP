<route lang="jsonc">
{
  "style": {
    "navigationBarTitleText": "成片工作台"
  }
}
</route>

<template>
  <view class="p-4 space-y-4">
    <view class="rounded-xl bg-white p-4 shadow-sm">
      <view class="flex items-center justify-between">
        <text class="font-semibold text-base">{{ detail?.project.title || '加载中...' }}</text>
        <button type="primary" size="mini" @click="handleQuickPublish">直发并挂小黄车</button>
      </view>
    </view>

    <!-- 折叠分节 1：四环节状态 -->
    <view class="rounded-xl bg-white p-4 shadow-sm space-y-2">
      <view class="font-semibold text-sm" @click="openSection = openSection === 'steps' ? '' : 'steps'">
        1. 四环节状态（点击展开/收起）
      </view>
      <view v-if="openSection === 'steps'" class="space-y-2 pt-2">
        <view v-for="step in detail?.stepRuns ?? []" :key="step.id" class="flex items-center justify-between border-b pb-2 text-xs">
          <text>{{ step.stepKey }}</text>
          <view class="flex items-center gap-2">
            <text class="text-gray-500">{{ step.status }}</text>
            <button v-if="step.status === 'failed'" size="mini" @click="handleRetry(step.id)">重试</button>
          </view>
        </view>
      </view>
    </view>

    <!-- 折叠分节 2：商品事实卡 -->
    <view class="rounded-xl bg-white p-4 shadow-sm space-y-2">
      <view class="font-semibold text-sm" @click="openSection = openSection === 'facts' ? '' : 'facts'">
        2. 商品事实卡
      </view>
      <view v-if="openSection === 'facts'" class="pt-2 text-xs text-gray-600 break-all">
        {{ detail?.project.factsJson || '尚未生成事实卡' }}
      </view>
    </view>

    <!-- 折叠分节 3：脚本与旁白 -->
    <view class="rounded-xl bg-white p-4 shadow-sm space-y-2">
      <view class="font-semibold text-sm" @click="openSection = openSection === 'scripts' ? '' : 'scripts'">
        3. 脚本与旁白（{{ detail?.scripts.length ?? 0 }} 条）
      </view>
      <view v-if="openSection === 'scripts'" class="space-y-3 pt-2">
        <view v-for="script in detail?.scripts ?? []" :key="script.id" class="rounded bg-slate-50 p-3 text-xs">
          <view class="font-medium">{{ script.title || script.angle }}</view>
          <view class="mt-1 text-gray-600">{{ script.voice }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from '@dcloudio/uni-app';
import { ref } from 'vue';
import {
  createAppPublishJob,
  getAppAiStudio,
  retryAppAiStep,
  submitAppPublishJob,
  type AppAiStudioDetail
} from '@/api/mkt';

const projectId = ref('');
const openSection = ref<'steps' | 'facts' | 'scripts' | ''>('steps');
const detail = ref<AppAiStudioDetail | null>(null);

const loadDetail = async () => {
  if (!projectId.value) return;
  detail.value = await getAppAiStudio(projectId.value);
};

const handleRetry = async (stepRunId: number) => {
  await retryAppAiStep(stepRunId);
  uni.showToast({ title: '已触发重试', icon: 'success' });
  await loadDetail();
};

const handleQuickPublish = async () => {
  const jobId = await createAppPublishJob({
    platform: 'douyin',
    assetId: 1,
    productId: detail.value?.project.productId,
    cartItemIds: [],
    title: detail.value?.project.title ?? '',
    videoUrl: ''
  });
  const res = await submitAppPublishJob(jobId);
  if (!res.accepted) {
    uni.showToast({ title: `${res.reason || '官方接口申请中'}，已转分享/导出`, icon: 'none' });
  }
  uni.switchTab({ url: '/pages/mkt/publish/index' });
};

onLoad((query) => {
  projectId.value = String(query?.id ?? '');
  void loadDetail();
});
</script>

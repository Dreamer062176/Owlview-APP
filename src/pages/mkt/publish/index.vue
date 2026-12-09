<route lang="jsonc">
{
  "style": {
    "navigationBarTitleText": "发布中心"
  }
}
</route>

<template>
  <view class="p-4 space-y-3">
    <view v-for="job in jobs" :key="job.id" class="rounded-xl bg-white p-4 shadow-sm space-y-2">
      <view class="flex items-center justify-between text-sm">
        <text class="font-medium">{{ job.platform }} · 任务 #{{ job.id }}</text>
        <text class="text-xs text-blue-600">{{ job.status }}</text>
      </view>
      <view class="text-xs text-gray-500">挂车状态：{{ job.cartStatus }} {{ job.error ? `| ${job.error}` : '' }}</view>
      <view class="flex flex-wrap gap-2 pt-1">
        <button size="mini" type="primary" @click="handleSubmit(job)">直发并挂小黄车</button>
        <button v-if="job.cartStatus === 'failed'" size="mini" @click="handleRetryCart(job.id)">重试挂车</button>
        <button size="mini" @click="handleCopyCart(job)">复制待挂 ID</button>
        <button v-if="job.status !== 'published'" size="mini" @click="handleMarkDone(job.id)">标记已发</button>
      </view>
    </view>
    <view v-if="jobs.length === 0" class="py-10 text-center text-xs text-gray-400">
      暂无发布任务，请先在 AI 成片中生成视频
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { ref } from 'vue';
import {
  listAppPublishJobs,
  markAppPublishDone,
  retryAppPublishCart,
  submitAppPublishJob,
  type AppPublishJob
} from '@/api/mkt';

const jobs = ref<AppPublishJob[]>([]);

const loadJobs = async () => {
  try {
    const res = await listAppPublishJobs(1, 20);
    jobs.value = res?.rows ?? [];
  } catch {
    jobs.value = [];
  }
};

const handleSubmit = async (job: AppPublishJob) => {
  const res = await submitAppPublishJob(job.id);
  if (!res.accepted) {
    uni.showToast({ title: `${res.reason || '官方接口申请中'}，请复制待挂 ID 并分享发布`, icon: 'none' });
  } else {
    uni.showToast({ title: '已提交官方直发', icon: 'success' });
  }
  await loadJobs();
};

const handleCopyCart = (job: AppPublishJob) => {
  uni.setClipboardData({
    data: job.cartJson || '',
    success: () => {
      uni.showToast({ title: '已复制待挂商品清单', icon: 'success' });
    }
  });
};

const handleRetryCart = async (id: number) => {
  const res = await retryAppPublishCart(id);
  uni.showToast({ title: res.attached ? '挂车重试成功' : res.reason || '挂车重试失败', icon: 'none' });
  await loadJobs();
};

const handleMarkDone = async (id: number) => {
  await markAppPublishDone(id);
  uni.showToast({ title: '已标记为已发布', icon: 'success' });
  await loadJobs();
};

onShow(() => {
  void loadJobs();
});
</script>

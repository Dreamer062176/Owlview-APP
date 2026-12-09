<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3">
    <wd-card v-for="job in jobs" :key="job.id" :title="`${job.platform} · 发布任务 #${job.id}`">
      <view class="space-y-2 pb-1">
        <view class="flex items-center gap-2">
          <wd-tag :type="job.status === 'published' ? 'success' : 'primary'" plain>{{ job.status }}</wd-tag>
          <wd-tag :type="job.cartStatus === 'attached' ? 'success' : 'warning'" plain>挂车：{{ job.cartStatus }}</wd-tag>
        </view>
        <view v-if="job.error" class="text-xs text-[#ff4d4f]">{{ job.error }}</view>
      </view>
      <template #footer>
        <view class="flex flex-wrap justify-end gap-2">
          <wd-button size="small" type="primary" @click="handleSubmit(job)">直发并挂小黄车</wd-button>
          <wd-button v-if="job.cartStatus === 'failed'" size="small" plain @click="handleRetryCart(job.id)">重试挂车</wd-button>
          <wd-button size="small" plain @click="handleCopyCart(job)">复制待挂 ID</wd-button>
          <wd-button v-if="job.status !== 'published'" size="small" type="success" plain @click="handleMarkDone(job.id)">
            标记已发
          </wd-button>
        </view>
      </template>
    </wd-card>

    <view v-if="jobs.length === 0" class="py-12 text-center text-xs text-[#8c8c8c]">暂无发布任务，请先在 AI 成片中生成视频</view>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '发布中心' } });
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

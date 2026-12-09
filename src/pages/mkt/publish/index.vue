<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3">
    <!-- 顶部按运营心智分组：全部 / 待处理 / 进行中 / 已完成 -->
    <view class="mx-3 mb-3 grid grid-cols-4 gap-1.5 rounded-xl bg-white p-1.5 shadow-xs">
      <view
        v-for="tab in groupTabs"
        :key="tab.value"
        class="rounded-lg py-1.5 text-center text-xs font-medium"
        :class="activeGroup === tab.value ? 'bg-[#1677ff] text-white' : 'text-[#595959]'"
        @click="activeGroup = tab.value"
      >
        {{ tab.label }}({{ tab.count }})
      </view>
    </view>

    <wd-card
      v-for="job in filteredJobs"
      :key="job.id"
      :title="`${job.platform} · 发布任务 #${job.id}`"
    >
      <view class="space-y-2 pb-1">
        <view class="flex flex-wrap items-center gap-1.5">
          <wd-tag :type="job.status === 'published' ? 'success' : job.status === 'failed' ? 'danger' : 'primary'" plain>
            {{ PUBLISH_STATUS_LABEL[job.status] ?? job.status }}
          </wd-tag>
          <wd-tag :type="job.cartStatus === 'attached' ? 'success' : job.cartStatus === 'failed' ? 'danger' : 'warning'" plain>
            挂车：{{ CART_STATUS_LABEL[job.cartStatus] ?? job.cartStatus }}
          </wd-tag>
        </view>

        <view v-if="parseJobPayload(job).title" class="text-xs font-medium text-[#262626]">
          {{ parseJobPayload(job).title }}
        </view>
        <view v-if="parseCartItemIds(job).length > 0" class="text-xs text-[#1677ff]">
          待挂 item_id：{{ parseCartItemIds(job).join(', ') }}
        </view>
        <view v-if="job.error || job.cartError" class="text-xs text-[#ff4d4f]">
          {{ job.error || job.cartError }}
        </view>
      </view>

      <template #footer>
        <view class="flex flex-wrap justify-end gap-2">
          <wd-button
            v-if="job.status !== 'published'"
            size="small"
            type="primary"
            @click="handleSubmit(job)"
          >
            直发并挂小黄车
          </wd-button>
          <wd-button
            v-if="parseJobPayload(job).videoUrl"
            size="small"
            plain
            @click="saveVideoToAlbumOrDownload(parseJobPayload(job).videoUrl)"
          >
            存相册/下载
          </wd-button>
          <wd-button size="small" plain @click="handleCopyBundle(job)">复制文案+ID</wd-button>
          <wd-button v-if="job.cartStatus === 'failed'" size="small" plain @click="handleRetryCart(job.id)">
            重试挂车
          </wd-button>
          <wd-button v-if="job.status !== 'published'" size="small" type="success" plain @click="handleMarkDone(job.id)">
            标记已发
          </wd-button>
          <wd-button
            v-if="job.cartStatus === 'pending' || job.cartStatus === 'failed'"
            size="small"
            type="warning"
            plain
            @click="handleMarkCart(job.id)"
          >
            标记已挂车
          </wd-button>
          <wd-button size="small" plain @click="openMetricPopup(job.id)">回填效果</wd-button>
        </view>
      </template>
    </wd-card>

    <view v-if="filteredJobs.length === 0" class="py-12 text-center text-xs text-[#8c8c8c]">
      当前分组暂无发布任务
    </view>

    <!-- 手动回填效果数据弹层 -->
    <wd-popup v-model="metricPopupVisible" position="bottom" round custom-style="padding: 16px;">
      <view class="space-y-3 pb-4">
        <view class="text-base font-semibold text-[#141414]">手动录入发布效果（任务 #{{ metricJobId }}）</view>
        <wd-input v-model="metricForm.plays" type="number" label="播放量" placeholder="请输入播放量" />
        <wd-input v-model="metricForm.cartClicks" type="number" label="小黄车点击" placeholder="请输入点击数" />
        <wd-input v-model="metricForm.gmvYuan" type="digit" label="成交额(元)" placeholder="请输入成交额" />
        <wd-input v-model="metricForm.remark" label="备注" placeholder="如：发布24小时数据" />
        <view class="grid grid-cols-2 gap-2 pt-2">
          <wd-button plain block @click="metricPopupVisible = false">取消</wd-button>
          <wd-button type="primary" block :loading="savingMetric" @click="handleSaveMetric">保存至看板</wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '发布中心' } });
import { onShow } from '@dcloudio/uni-app';
import { computed, reactive, ref } from 'vue';
import {
  listAppPublishJobs,
  markAppPublishCartAttached,
  markAppPublishDone,
  recordAppManualMetric,
  retryAppPublishCart,
  submitAppPublishJob,
  type AppPublishJob
} from '@/api/mkt';
import { CART_STATUS_LABEL, PUBLISH_STATUS_LABEL, saveVideoToAlbumOrDownload } from '@/utils/mkt-helpers';

const jobs = ref<AppPublishJob[]>([]);
const activeGroup = ref<'all' | 'todo' | 'running' | 'done'>('all');
const metricPopupVisible = ref(false);
const metricJobId = ref<number | null>(null);
const savingMetric = ref(false);

const metricForm = reactive({
  plays: '',
  cartClicks: '',
  gmvYuan: '',
  remark: ''
});

const isTodo = (j: AppPublishJob) =>
  j.status === 'failed' ||
  j.status === 'pending_api' ||
  j.status === 'exported' ||
  j.cartStatus === 'failed' ||
  (j.status === 'published' && j.cartStatus === 'pending');

const isRunning = (j: AppPublishJob) =>
  !isTodo(j) && ['draft', 'ready', 'scheduled', 'submitting', 'pending_review'].includes(j.status);

const isDone = (j: AppPublishJob) => j.status === 'published' && j.cartStatus !== 'pending' && j.cartStatus !== 'failed';

const groupTabs = computed(() => [
  { label: '全部', value: 'all' as const, count: jobs.value.length },
  { label: '待处理', value: 'todo' as const, count: jobs.value.filter(isTodo).length },
  { label: '进行中', value: 'running' as const, count: jobs.value.filter(isRunning).length },
  { label: '已完成', value: 'done' as const, count: jobs.value.filter(isDone).length }
]);

const filteredJobs = computed(() => {
  if (activeGroup.value === 'todo') return jobs.value.filter(isTodo);
  if (activeGroup.value === 'running') return jobs.value.filter(isRunning);
  if (activeGroup.value === 'done') return jobs.value.filter(isDone);
  return jobs.value;
});

const parseJobPayload = (job: AppPublishJob): { title?: string; body?: string; videoUrl?: string } => {
  try {
    return JSON.parse(job.payloadJson || '{}') as { title?: string; body?: string; videoUrl?: string };
  } catch {
    return {};
  }
};

const parseCartItemIds = (job: AppPublishJob): string[] => {
  try {
    const obj = JSON.parse(job.cartJson || '{}') as { cartItemIds?: string[] };
    return obj.cartItemIds ?? [];
  } catch {
    return [];
  }
};

const loadJobs = async () => {
  try {
    const res = await listAppPublishJobs(1, 50);
    jobs.value = res?.rows ?? [];
  } catch {
    jobs.value = [];
  }
};

const handleSubmit = async (job: AppPublishJob) => {
  const res = await submitAppPublishJob(job.id);
  if (!res.accepted) {
    uni.showToast({ title: `${res.reason || '官方接口申请中'}，请存相册并复制文案+ID发布`, icon: 'none' });
  } else {
    uni.showToast({ title: '已提交官方直发', icon: 'success' });
  }
  await loadJobs();
};

const handleCopyBundle = (job: AppPublishJob) => {
  const payload = parseJobPayload(job);
  const ids = parseCartItemIds(job);
  const lines = [
    payload.title ? `标题：${payload.title}` : '',
    payload.body ? `文案：${payload.body}` : '',
    ids.length > 0 ? `待挂 item_id：${ids.join(',')}` : ''
  ].filter(Boolean);
  uni.setClipboardData({
    data: lines.join('\n') || job.cartJson || `发布任务 #${job.id}`,
    success: () => {
      uni.showToast({ title: '已复制文案与待挂 ID', icon: 'success' });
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

const handleMarkCart = async (id: number) => {
  await markAppPublishCartAttached(id);
  uni.showToast({ title: '已标记为已挂车', icon: 'success' });
  await loadJobs();
};

const openMetricPopup = (id: number) => {
  metricJobId.value = id;
  metricForm.plays = '';
  metricForm.cartClicks = '';
  metricForm.gmvYuan = '';
  metricForm.remark = '';
  metricPopupVisible.value = true;
};

const handleSaveMetric = async () => {
  if (!metricJobId.value) return;
  savingMetric.value = true;
  try {
    await recordAppManualMetric(metricJobId.value, {
      plays: Number(metricForm.plays) || 0,
      cartClicks: Number(metricForm.cartClicks) || 0,
      gmvFen: Math.round((Number(metricForm.gmvYuan) || 0) * 100),
      remark: metricForm.remark
    });
    uni.showToast({ title: '效果数据已回填至看板', icon: 'success' });
    metricPopupVisible.value = false;
  } finally {
    savingMetric.value = false;
  }
};

onShow(() => {
  void loadJobs();
});
</script>

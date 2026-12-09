<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-10 pt-3 space-y-3">
    <wd-card title="1. 选择成片模板">
      <view class="space-y-2">
        <view
          v-for="tpl in templates"
          :key="tpl.id"
          class="flex items-center justify-between rounded-lg border p-3 text-xs"
          :class="selectedId === tpl.id ? 'border-[#1677ff] bg-[#e6f4ff]/60 text-[#1677ff]' : 'border-[#f0f0f0] bg-[#fafafa]'"
          @click="selectedId = tpl.id"
        >
          <text class="font-medium">{{ tpl.name }}</text>
          <wd-tag :type="selectedId === tpl.id ? 'primary' : 'default'" plain>{{ tpl.aspect }} · {{ tpl.durationSec }}s</wd-tag>
        </view>
      </view>
    </wd-card>

    <wd-card title="2. 选择投放平台">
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
      <text v-else class="text-xs text-[#8c8c8c]">暂无已启用平台</text>
    </wd-card>

    <wd-card title="3. 现场录音作口播（APP 独有）">
      <view class="flex items-center justify-between">
        <view class="flex items-center gap-2">
          <wd-button v-if="!recording" type="primary" size="small" :disabled="uploading" @click="startRecord">
            开始录音
          </wd-button>
          <wd-button v-else type="error" size="small" @click="stopRecord">停止录音</wd-button>
        </view>
        <text class="text-xs text-[#8c8c8c]">
          {{ uploading ? '正在上传录音...' : uploadedAudioUrl ? '录音已上传就绪' : '未录音（走默认 TTS）' }}
        </text>
      </view>
    </wd-card>

    <view class="px-3">
      <wd-button type="primary" block :loading="submitting" :disabled="uploading" @click="handleRender">
        提交模板渲染（冻结 10 点）
      </wd-button>
    </view>

    <wd-card title="4. 我的模板成片">
      <view class="space-y-3">
        <view v-for="job in jobs" :key="job.id" class="space-y-2 rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 text-xs">
          <view class="flex items-center justify-between">
            <text class="font-medium">任务 #{{ job.id }}</text>
            <wd-tag :type="job.status === 'succeeded' ? 'success' : job.status === 'failed' ? 'danger' : 'primary'" plain>
              {{ job.status }}
            </wd-tag>
          </view>
          <view v-if="job.error" class="text-[#ff4d4f]">{{ job.error }}</view>
          <video v-if="job.resultUrl" :src="resolveMediaUrl(job.resultUrl)" controls class="h-44 w-full rounded bg-black" />
        </view>
        <view v-if="jobs.length === 0" class="py-6 text-center text-xs text-[#8c8c8c]">暂无渲染记录，提交上方表单即可生成视频</view>
      </view>
      <template #footer>
        <wd-button size="small" plain @click="loadJobs">刷新任务</wd-button>
      </template>
    </wd-card>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '模板成片（录音口播）' } });
import { onHide, onShow, onUnload } from '@dcloudio/uni-app';
import { ref } from 'vue';
import {
  listAppPlatforms,
  listAppTemplates,
  pageAppRenderJobs,
  submitAppTemplateRender,
  type AppPlatformType,
  type AppRenderJob,
  type AppTemplate
} from '@/api/mkt';
import { uploadOssFile } from '@/utils/oss-file';

const templates = ref<AppTemplate[]>([]);
const platforms = ref<AppPlatformType[]>([]);
const jobs = ref<AppRenderJob[]>([]);
const selectedId = ref<number | null>(null);
const selectedPlatform = ref('');
const recording = ref(false);
const uploading = ref(false);
const uploadedAudioUrl = ref('');
const submitting = ref(false);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const resolveMediaUrl = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const prefix = import.meta.env.VITE_APP_PROXY_ENABLE === 'true' ? import.meta.env.VITE_APP_PROXY_PREFIX || '' : import.meta.env.VITE_SERVER_BASEURL || '';
  return `${prefix}${url.startsWith('/') ? url : `/${url}`}`;
};

const stopPolling = () => {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

const loadJobs = async () => {
  try {
    const res = await pageAppRenderJobs(1, 10);
    jobs.value = res?.rows ?? [];
    const active = jobs.value.some((j) => j.status === 'pending' || j.status === 'rendering');
    if (active) {
      if (!pollTimer) {
        pollTimer = setInterval(() => {
          void loadJobs();
        }, 4000);
      }
    } else {
      stopPolling();
    }
  } catch {
    jobs.value = [];
  }
};

const startRecord = () => {
  const recorder = uni.getRecorderManager();
  recorder.onStop(async (res) => {
    recording.value = false;
    const tempPath = res.tempFilePath || '';
    if (!tempPath) return;
    uploading.value = true;
    try {
      const oss = await uploadOssFile(tempPath, 'mkt-audio');
      uploadedAudioUrl.value = oss.url || '';
      uni.showToast({ title: '录音已上传', icon: 'success' });
    } catch {
      uploadedAudioUrl.value = '';
    } finally {
      uploading.value = false;
    }
  });
  recording.value = true;
  recorder.start({ format: 'mp3' });
};

const stopRecord = () => {
  uni.getRecorderManager().stop();
};

const handleRender = async () => {
  if (!selectedId.value) {
    uni.showToast({ title: '请先选择模板', icon: 'none' });
    return;
  }
  if (!selectedPlatform.value) {
    uni.showToast({ title: '请先选择投放平台', icon: 'none' });
    return;
  }
  if (uploading.value) {
    uni.showToast({ title: '请等待录音上传完成', icon: 'none' });
    return;
  }
  submitting.value = true;
  try {
    const res = await submitAppTemplateRender({
      templateId: selectedId.value,
      platform: selectedPlatform.value,
      voiceMode: uploadedAudioUrl.value ? 'record' : 'tts',
      audioUrl: uploadedAudioUrl.value
    });
    uni.showToast({
      title: res?.qrRiskWarning || '已提交 ffmpeg 渲染任务',
      icon: res?.qrRiskWarning ? 'none' : 'success'
    });
    await loadJobs();
  } finally {
    submitting.value = false;
  }
};

onShow(async () => {
  try {
    const [tpls, plts] = await Promise.all([listAppTemplates(), listAppPlatforms(), loadJobs()]);
    templates.value = tpls ?? [];
    platforms.value = plts ?? [];
    if (!selectedId.value && templates.value.length > 0) selectedId.value = templates.value[0].id;
    if (!selectedPlatform.value && platforms.value.length > 0) selectedPlatform.value = platforms.value[0].platformKey;
  } catch {
    templates.value = [];
  }
});

onHide(stopPolling);
onUnload(stopPolling);
</script>

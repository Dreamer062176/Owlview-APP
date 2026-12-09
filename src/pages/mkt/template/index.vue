<route lang="jsonc">
{
  "style": {
    "navigationBarTitleText": "模板成片（录音口播）"
  }
}
</route>

<template>
  <view class="p-4 space-y-4">
    <view class="rounded-xl bg-white p-4 shadow-sm space-y-3">
      <view class="text-sm font-semibold">1. 选择模板</view>
      <view class="space-y-2">
        <view
          v-for="tpl in templates"
          :key="tpl.id"
          class="rounded border p-2 text-xs"
          :class="selectedId === tpl.id ? 'border-blue-500 bg-blue-50' : ''"
          @click="selectedId = tpl.id"
        >
          {{ tpl.name }} ({{ tpl.aspect }} · {{ tpl.durationSec }}s)
        </view>
      </view>
    </view>

    <view class="rounded-xl bg-white p-4 shadow-sm space-y-3">
      <view class="text-sm font-semibold">2. 现场录音作口播（APP 独有）</view>
      <view class="flex items-center gap-3">
        <button v-if="!recording" type="primary" size="mini" @click="startRecord">开始录音</button>
        <button v-else type="warn" size="mini" @click="stopRecord">停止录音</button>
        <text class="text-xs text-gray-500">{{ recordPath ? '已录制音频' : '未录音（也可走默认 TTS）' }}</text>
      </view>
    </view>

    <button type="primary" :loading="submitting" @click="handleRender">提交模板渲染（冻结 10 点）</button>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { ref } from 'vue';
import { listAppTemplates, submitAppTemplateRender, type AppTemplate } from '@/api/mkt';

const templates = ref<AppTemplate[]>([]);
const selectedId = ref<number | null>(null);
const recording = ref(false);
const recordPath = ref('');
const submitting = ref(false);

const startRecord = () => {
  const recorder = uni.getRecorderManager();
  recorder.onStop((res) => {
    recording.value = false;
    recordPath.value = res.tempFilePath || '';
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
  submitting.value = true;
  try {
    await submitAppTemplateRender({
      templateId: selectedId.value,
      platform: 'douyin',
      voiceMode: recordPath.value ? 'record' : 'tts',
      audioUrl: recordPath.value
    });
    uni.showToast({ title: '已提交 ffmpeg 渲染任务', icon: 'success' });
  } finally {
    submitting.value = false;
  }
};

onShow(async () => {
  try {
    templates.value = await listAppTemplates();
    if (!selectedId.value && templates.value.length > 0) {
      selectedId.value = templates.value[0].id;
    }
  } catch {
    templates.value = [];
  }
});
</script>

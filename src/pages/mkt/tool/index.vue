<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-10 pt-3 space-y-3">
    <wd-card title="AI 创意工具箱（备图 / 备片）">
      <view class="space-y-3">
        <wd-select-picker
          v-if="tools.length > 0"
          v-model="selectedToolKey"
          type="radio"
          label="选择工具"
          :columns="tools"
          value-key="toolKey"
          label-key="name"
          align-right
          placeholder="请选择 AI 工具"
        />
        <view v-else class="text-xs text-[#8c8c8c]">管理员暂未启用工具项</view>

        <!-- 图生图 / 图生视频 参考图上传区 -->
        <view v-if="needsRefImage" class="flex items-center gap-3 rounded-xl border border-dashed border-[#1677ff] bg-[#e6f4ff]/30 p-3">
          <image
            v-if="refImageUrl"
            :src="resolveMediaUrl(refImageUrl)"
            mode="aspectFill"
            class="h-14 w-14 shrink-0 rounded-lg bg-white"
          />
          <view v-else class="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-white text-[11px] text-[#1677ff]">
            参考图
          </view>
          <view class="flex-1 space-y-1">
            <view class="text-xs text-[#262626]">当前工具需要上传参考图（商品图 / 原图）</view>
            <wd-button size="small" plain :loading="uploadingImg" @click="handleUploadRefImage">
              {{ refImageUrl ? '更换参考图' : '拍照 / 相册传图' }}
            </wd-button>
          </view>
        </view>

        <wd-textarea v-model="prompt" placeholder="描述你想生成的商品场景图、主图背景或镜头画面..." :maxlength="500" show-word-limit />

        <wd-button type="primary" block :loading="submitting" @click="handleGenerate">
          提交生成素材
        </wd-button>
      </view>
    </wd-card>

    <wd-card :title="`近期生成记录（${records.length}）`">
      <view class="space-y-3">
        <view
          v-for="rec in records"
          :key="rec.id"
          class="space-y-2 rounded-xl border border-[#f0f0f0] bg-[#fafafa] p-3 text-xs"
        >
          <view class="flex items-center justify-between">
            <text class="font-medium text-[#141414]">{{ rec.toolKey }} · #{{ rec.id }}</text>
            <wd-tag :type="rec.status === 'succeeded' ? 'success' : rec.status === 'failed' ? 'danger' : 'primary'" plain>
              {{ TASK_STATUS_LABEL[rec.status] ?? rec.status }}
            </wd-tag>
          </view>
          <view class="line-clamp-2 text-[#595959]">{{ rec.prompt }}</view>
          <image
            v-if="rec.resultUrl && !rec.resultUrl.endsWith('.mp4')"
            :src="resolveMediaUrl(rec.resultUrl)"
            mode="aspectFill"
            class="h-40 w-full rounded-lg bg-white"
            @click="previewImage(rec.resultUrl)"
          />
          <video
            v-else-if="rec.resultUrl"
            :src="resolveMediaUrl(rec.resultUrl)"
            controls
            class="h-44 w-full rounded-lg bg-black"
          />
        </view>
        <view v-if="records.length === 0" class="py-6 text-center text-xs text-[#8c8c8c]">暂无工具箱生成记录</view>
      </view>
    </wd-card>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '工具箱' } });
import { onHide, onShow, onUnload } from '@dcloudio/uni-app';
import { computed, ref } from 'vue';
import {
  generateAppToolAsset,
  listAppTools,
  pageAppToolRecords,
  type AppGenAsset,
  type AppTool
} from '@/api/mkt';
import { resolveMediaUrl, TASK_STATUS_LABEL } from '@/utils/mkt-helpers';
import { chooseImageFile, uploadOssFile } from '@/utils/oss-file';

const tools = ref<AppTool[]>([]);
const records = ref<AppGenAsset[]>([]);
const selectedToolKey = ref('');
const prompt = ref('');
const refImageUrl = ref('');
const uploadingImg = ref(false);
const submitting = ref(false);
let pollTimer: ReturnType<typeof setInterval> | null = null;

const needsRefImage = computed(() => {
  const k = selectedToolKey.value.toLowerCase();
  return k.includes('img2') || k.includes('i2i') || k.includes('i2v');
});

const stopPolling = () => {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

const syncPolling = () => {
  const hasActive = records.value.some((r) => ['pending', 'queued', 'running', 'submitted', 'polling'].includes(r.status));
  if (hasActive && !pollTimer) {
    pollTimer = setInterval(() => {
      void loadRecords();
    }, 4000);
  } else if (!hasActive) {
    stopPolling();
  }
};

const loadRecords = async () => {
  const recPage = await pageAppToolRecords(1, 20).catch(() => null);
  records.value = recPage?.rows ?? [];
  syncPolling();
};

const loadAll = async () => {
  const [toolList] = await Promise.all([listAppTools().catch(() => []), loadRecords()]);
  tools.value = toolList ?? [];
  if (!selectedToolKey.value && tools.value.length > 0) {
    selectedToolKey.value = tools.value[0].toolKey;
  }
};

const handleUploadRefImage = async () => {
  uploadingImg.value = true;
  try {
    const filePath = await chooseImageFile();
    if (!filePath) return;
    const oss = await uploadOssFile(filePath, 'mkt-tool-ref');
    refImageUrl.value = oss.url || '';
    uni.showToast({ title: '参考图上传成功', icon: 'success' });
  } finally {
    uploadingImg.value = false;
  }
};

const handleGenerate = async () => {
  if (!selectedToolKey.value) {
    uni.showToast({ title: '请先选择工具', icon: 'none' });
    return;
  }
  if (needsRefImage.value && !refImageUrl.value.trim()) {
    uni.showToast({ title: '图生图/图生视频工具必须先上传参考图', icon: 'none' });
    return;
  }
  if (!prompt.value.trim()) {
    uni.showToast({ title: '请输入生成提示词', icon: 'none' });
    return;
  }
  submitting.value = true;
  try {
    await generateAppToolAsset({
      toolKey: selectedToolKey.value,
      prompt: prompt.value.trim(),
      refImageUrl: refImageUrl.value.trim() || undefined
    });
    prompt.value = '';
    uni.showToast({ title: '已提交生成任务', icon: 'success' });
    await loadRecords();
  } finally {
    submitting.value = false;
  }
};

const previewImage = (url: string) => {
  const full = resolveMediaUrl(url);
  uni.previewImage({ urls: [full], current: full });
};

onShow(() => {
  void loadAll();
});
onHide(stopPolling);
onUnload(stopPolling);
</script>

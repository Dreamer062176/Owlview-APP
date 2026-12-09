<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-10 pt-3 space-y-3">
    <wd-card title="AI 创意工具箱（备图 / 备片）">
      <view class="space-y-3">
        <view v-if="tools.length > 0" class="flex flex-wrap gap-1.5">
          <wd-tag
            v-for="t in tools"
            :key="t.toolKey"
            :type="selectedToolKey === t.toolKey ? 'primary' : 'default'"
            :plain="selectedToolKey !== t.toolKey"
            round
            @click="selectedToolKey = t.toolKey"
          >
            {{ t.name }}
          </wd-tag>
        </view>
        <view v-else class="text-xs text-[#8c8c8c]">管理员暂未启用工具项</view>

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
import { onShow } from '@dcloudio/uni-app';
import { ref } from 'vue';
import {
  generateAppToolAsset,
  listAppTools,
  pageAppToolRecords,
  type AppGenAsset,
  type AppTool
} from '@/api/mkt';
import { resolveMediaUrl, TASK_STATUS_LABEL } from '@/utils/mkt-helpers';

const tools = ref<AppTool[]>([]);
const records = ref<AppGenAsset[]>([]);
const selectedToolKey = ref('');
const prompt = ref('');
const submitting = ref(false);

const loadAll = async () => {
  const [toolList, recPage] = await Promise.all([
    listAppTools().catch(() => []),
    pageAppToolRecords(1, 20).catch(() => null)
  ]);
  tools.value = toolList ?? [];
  records.value = recPage?.rows ?? [];
  if (!selectedToolKey.value && tools.value.length > 0) {
    selectedToolKey.value = tools.value[0].toolKey;
  }
};

const handleGenerate = async () => {
  if (!selectedToolKey.value) {
    uni.showToast({ title: '请先选择工具', icon: 'none' });
    return;
  }
  if (!prompt.value.trim()) {
    uni.showToast({ title: '请输入生成提示词', icon: 'none' });
    return;
  }
  submitting.value = true;
  try {
    await generateAppToolAsset({ toolKey: selectedToolKey.value, prompt: prompt.value.trim() });
    prompt.value = '';
    uni.showToast({ title: '已提交生成任务', icon: 'success' });
    await loadAll();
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
</script>

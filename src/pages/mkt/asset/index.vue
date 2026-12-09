<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-10 pt-3">
    <view class="mx-3 mb-3 grid grid-cols-4 gap-1.5 rounded-xl bg-white p-1.5 shadow-xs">
      <view
        v-for="tab in kindTabs"
        :key="tab.value"
        class="rounded-lg py-1.5 text-center text-xs font-medium"
        :class="kindFilter === tab.value ? 'bg-[#1677ff] text-white' : 'text-[#595959]'"
        @click="changeKind(tab.value)"
      >
        {{ tab.label }}
      </view>
    </view>

    <view class="mx-3 space-y-3">
      <view
        v-for="item in rows"
        :key="item.id"
        class="overflow-hidden rounded-xl border border-[#f0f0f0] bg-white p-3 shadow-xs space-y-2"
      >
        <view class="flex items-center justify-between text-xs">
          <view class="flex items-center gap-1.5 min-w-0">
            <wd-tag type="primary" plain>{{ kindLabelMap[item.kind] ?? item.kind }}</wd-tag>
            <text class="truncate font-semibold text-[#141414]">{{ parseTitle(item) }}</text>
          </view>
          <text class="shrink-0 text-[#8c8c8c]">{{ item.createTime?.slice(5, 16) }}</text>
        </view>

        <video
          v-if="item.kind === 'video' && item.url"
          :src="resolveMediaUrl(item.url)"
          controls
          class="h-48 w-full rounded-lg bg-black"
        />
        <image
          v-else-if="item.kind === 'image' && item.url"
          :src="resolveMediaUrl(item.url)"
          mode="aspectFill"
          class="h-44 w-full rounded-lg bg-[#f5f5f5]"
        />
        <view v-else class="rounded-lg bg-[#fafafa] p-2.5 text-xs leading-5 text-[#434343]">
          {{ parseCopyPreview(item) }}
        </view>

        <view class="flex flex-wrap justify-end gap-2 pt-1">
          <wd-button
            v-if="item.kind === 'video' && item.url"
            size="small"
            plain
            @click="saveVideoToAlbumOrDownload(item.url)"
          >
            存相册/下载
          </wd-button>
          <wd-button v-if="item.kind === 'copy'" size="small" plain @click="handleCopyText(item)">复制文案</wd-button>
          <wd-button size="small" plain @click="handleShare(item)">分享看稿</wd-button>
          <wd-button v-if="item.kind !== 'copy'" size="small" type="primary" plain @click="handleDirectPublish(item)">
            直发挂车
          </wd-button>
        </view>
      </view>

      <view v-if="rows.length === 0" class="py-12 text-center text-xs text-[#8c8c8c]">
        暂无作品，AI 成片、模板成片、文案、桌面画布成品均自动沉淀在此
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '作品库' } });
import { onShow } from '@dcloudio/uni-app';
import { ref } from 'vue';
import {
  createAppPublishJob,
  createAppShareReview,
  listAppPlatforms,
  pageAppAssets,
  submitAppPublishJob,
  type AppAsset
} from '@/api/mkt';
import { resolveMediaUrl, saveVideoToAlbumOrDownload } from '@/utils/mkt-helpers';

const kindTabs = [
  { label: '全部', value: '' },
  { label: '视频', value: 'video' },
  { label: '图片', value: 'image' },
  { label: '文案', value: 'copy' }
];
const kindLabelMap: Record<string, string> = { video: '视频', image: '图片', copy: '文案', audio: '音频' };

const kindFilter = ref('');
const rows = ref<AppAsset[]>([]);

const parseTitle = (item: AppAsset): string => {
  try {
    const obj = JSON.parse(item.extraJson || '{}') as { title?: string };
    if (obj.title) return obj.title;
  } catch {
    // ignore
  }
  return `${kindLabelMap[item.kind] ?? item.kind}作品 #${item.id}`;
};

const loadAssets = async () => {
  const res = await pageAppAssets(1, 30, kindFilter.value || undefined).catch(() => null);
  rows.value = res?.rows ?? [];
};

const changeKind = (k: string) => {
  kindFilter.value = k;
  void loadAssets();
};

const handleShare = async (item: AppAsset) => {
  const res = await createAppShareReview({
    title: parseTitle(item),
    kind: item.kind || 'video',
    mediaUrl: resolveMediaUrl(item.url),
    expireDays: 7
  });
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
  uni.setClipboardData({
    data: `${origin}${res.sharePath}`,
    success: () => uni.showToast({ title: '已复制 7 天只读看稿链接', icon: 'success' })
  });
};

const parseCopyPreview = (item: AppAsset): string => {
  try {
    const obj = JSON.parse(item.extraJson || '{}') as { body?: string; voiceover?: string; title?: string };
    return obj.body || obj.voiceover || obj.title || '文案内容';
  } catch {
    return item.extraJson || '文案内容';
  }
};

const handleCopyText = (item: AppAsset) => {
  uni.setClipboardData({
    data: parseCopyPreview(item),
    success: () => uni.showToast({ title: '已复制文案', icon: 'success' })
  });
};

const handleDirectPublish = async (item: AppAsset) => {
  const plts = await listAppPlatforms().catch(() => []);
  const platform = plts?.[0]?.platformKey || 'douyin';
  const jobId = await createAppPublishJob({
    platform,
    assetId: item.id,
    cartItemIds: [],
    title: parseTitle(item),
    videoUrl: item.url || ''
  });
  await submitAppPublishJob(jobId).catch(() => null);
  uni.showToast({ title: '已带此作品创建发布任务', icon: 'success' });
  uni.switchTab({ url: '/pages/mkt/publish/index' });
};

onShow(() => {
  void loadAssets();
});
</script>

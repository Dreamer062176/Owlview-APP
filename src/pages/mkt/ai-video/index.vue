<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3">
    <wd-card title="快速新建 AI 成片">
      <view class="space-y-3">
        <wd-input v-model="title" clearable placeholder="输入成片项目标题" />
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
        <view class="flex items-center gap-2">
          <view class="flex-1">
            <wd-input v-model="imageUrl" clearable placeholder="商品主图 URL 或点击上传" />
          </view>
          <wd-button size="small" plain :loading="uploading" @click="handleUploadImage">上传图</wd-button>
        </view>
        <view class="flex items-center gap-2">
          <wd-button type="primary" block :loading="creating" @click="handleCreate">生成脚本并进入工作台</wd-button>
        </view>
        <view class="pt-1 text-right">
          <text class="text-xs text-[#1677ff]" @click="goTemplate">去模板成片（现场录音口播） ›</text>
        </view>
      </view>
    </wd-card>

    <view class="mt-2">
      <wd-card v-for="item in projects" :key="item.id" :title="item.title">
        <view class="text-xs text-[#8c8c8c]">更新时间：{{ item.updateTime }}</view>
        <template #footer>
          <wd-button size="small" type="primary" plain @click="openStudio(item.id)">进入成片工作台</wd-button>
        </template>
      </wd-card>
      <view v-if="projects.length === 0" class="py-10 text-center text-xs text-[#8c8c8c]">暂无 AI 成片项目，可在上方快速创建</view>
    </view>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: 'AI 成片' } });
import { onShow } from '@dcloudio/uni-app';
import { ref } from 'vue';
import {
  createAppAiProject,
  listAppAiProjects,
  listAppPlatforms,
  listAppProducts,
  type AppAiProject,
  type AppPlatformType
} from '@/api/mkt';
import { chooseImageFile, uploadOssFile } from '@/utils/oss-file';

const projects = ref<AppAiProject[]>([]);
const platforms = ref<AppPlatformType[]>([]);
const selectedPlatform = ref('');
const prefillProductId = ref<number | undefined>(undefined);
const title = ref('');
const imageUrl = ref('');
const uploading = ref(false);
const creating = ref(false);

const loadData = async () => {
  try {
    const [projRes, pltRes] = await Promise.all([listAppAiProjects(1, 20), listAppPlatforms()]);
    projects.value = projRes?.rows ?? [];
    platforms.value = pltRes ?? [];
    if (!selectedPlatform.value && platforms.value.length > 0) {
      selectedPlatform.value = platforms.value[0].platformKey;
    }

    const prefillId = uni.getStorageSync('mkt_prefill_product_id');
    if (prefillId) {
      uni.removeStorageSync('mkt_prefill_product_id');
      const prodRes = await listAppProducts(1, 50);
      const found = (prodRes?.rows ?? []).find((p) => String(p.id) === String(prefillId));
      if (found) {
        prefillProductId.value = found.id;
        title.value = `${found.title} · 带货成片`;
        imageUrl.value = found.coverUrl || '';
      }
    }
  } catch {
    projects.value = [];
  }
};

const handleUploadImage = async () => {
  uploading.value = true;
  try {
    const filePath = await chooseImageFile();
    const oss = await uploadOssFile(filePath, 'mkt-product');
    imageUrl.value = oss.url || '';
    uni.showToast({ title: '上传成功', icon: 'success' });
  } catch {
    // handled
  } finally {
    uploading.value = false;
  }
};

const handleCreate = async () => {
  if (!title.value.trim()) {
    uni.showToast({ title: '请输入项目标题', icon: 'none' });
    return;
  }
  if (!imageUrl.value.trim()) {
    uni.showToast({ title: '请上传或填写至少 1 张商品图', icon: 'none' });
    return;
  }
  if (!selectedPlatform.value) {
    uni.showToast({ title: '请选择投放平台', icon: 'none' });
    return;
  }
  creating.value = true;
  try {
    const id = await createAppAiProject({
      productId: prefillProductId.value,
      title: title.value.trim(),
      productImages: [imageUrl.value.trim()],
      platform: selectedPlatform.value,
      language: 'zh',
      angles: ['pain', 'feature'],
      description: ''
    });
    title.value = '';
    imageUrl.value = '';
    prefillProductId.value = undefined;
    uni.showToast({ title: '已创建成片项目', icon: 'success' });
    if (id) openStudio(id);
    else await loadData();
  } finally {
    creating.value = false;
  }
};

const openStudio = (id: number) => {
  uni.navigateTo({ url: `/pages/mkt/ai-video/studio?id=${id}` });
};

const goTemplate = () => {
  uni.navigateTo({ url: '/pages/mkt/template/index' });
};

onShow(() => {
  void loadData();
});
</script>

<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3">
    <wd-card title="新建 AI 营销成片">
      <view class="space-y-3">
        <wd-input v-model="title" clearable placeholder="项目标题（如：夏季防晒霜爆款推广）" />

        <!-- 商品图多图九宫格（1-4 张） -->
        <view class="space-y-1.5">
          <view class="flex items-center justify-between text-xs text-[#595959]">
            <text>商品图（1–4 张，必填）</text>
            <text class="text-[#8c8c8c]">{{ imageUrls.length }} / 4</text>
          </view>
          <view class="grid grid-cols-4 gap-2">
            <view
              v-for="(url, idx) in imageUrls"
              :key="idx"
              class="relative h-20 overflow-hidden rounded-lg border border-[#e5e5e5] bg-white"
            >
              <image :src="resolveMediaUrl(url)" mode="aspectFill" class="h-full w-full" />
              <view
                class="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-[10px] text-white"
                @click="imageUrls.splice(idx, 1)"
              >
                ×
              </view>
            </view>
            <view
              v-if="imageUrls.length < 4"
              class="flex h-20 flex-col items-center justify-center rounded-lg border border-dashed border-[#1677ff] bg-[#e6f4ff]/40 text-xs text-[#1677ff]"
              @click="handleAddImage"
            >
              <text class="text-lg leading-none">+</text>
              <text class="mt-0.5 text-[10px]">{{ uploading ? '上传中' : '拍照/选图' }}</text>
            </view>
          </view>
        </view>

        <!-- 投放平台与创意角度（移动端下拉选择器） -->
        <view class="overflow-hidden rounded-xl border border-[#f0f0f0] bg-white">
          <wd-select-picker
            v-if="platforms.length > 0"
            v-model="selectedPlatform"
            type="radio"
            label="投放平台"
            :columns="platforms"
            value-key="platformKey"
            label-key="name"
            align-right
            filterable
            placeholder="请选择投放平台"
          />
          <wd-select-picker
            v-model="selectedAngles"
            type="checkbox"
            label="创意角度"
            :columns="angleOptions"
            value-key="key"
            label-key="name"
            :min="1"
            align-right
            ellipsis
            placeholder="请选择创意角度（可多选）"
          />
          <wd-select-picker
            v-if="textModels.length > 0"
            v-model="selectedTextModel"
            type="radio"
            label="脚本文本模型"
            :columns="textModels"
            value-key="modelKey"
            label-key="name"
            align-right
            placeholder="请选择文本模型"
          />
          <wd-select-picker
            v-if="videoModels.length > 0"
            v-model="selectedVideoModel"
            type="radio"
            label="出片视频模型"
            :columns="videoModels"
            value-key="modelKey"
            label-key="name"
            align-right
            placeholder="请选择视频模型"
          />
        </view>
        <view v-if="textModels.length === 0 || videoModels.length === 0" class="text-[11px] text-[#d46b08]">
          后台尚未启用{{ textModels.length === 0 ? '文本' : '' }}{{ textModels.length === 0 && videoModels.length === 0 ? '与' : '' }}{{ videoModels.length === 0 ? '视频' : '' }}模型，请联系管理员在「渠道与模型」中启用
        </view>

        <!-- 参考视频（可选，≤15 秒硬校验） -->
        <view class="rounded-lg bg-[#fafafa] p-2.5 space-y-1.5">
          <view class="flex items-center justify-between text-xs">
            <text class="text-[#595959]">参考视频（选填，≤ 15 秒，解锁跟拍）</text>
            <wd-button size="small" plain :loading="uploadingVideo" @click="handlePickRefVideo">
              {{ refVideoUrl ? '重选视频' : '选择参考片' }}
            </wd-button>
          </view>
          <view v-if="refVideoUrl" class="flex items-center justify-between text-[11px] text-[#389e0d]">
            <text>已上传参考片（{{ refVideoDuration }} 秒）</text>
            <text class="text-[#ff4d4f]" @click="clearRefVideo">移除</text>
          </view>
        </view>

        <!-- 补充描述 -->
        <wd-textarea
          v-model="description"
          placeholder="补充卖点、适用人群、活动价等（选填，≤1000字）"
          :maxlength="1000"
          show-word-limit
        />

        <!-- 授权确认 + 预估报价 -->
        <view class="flex items-center justify-between rounded-lg bg-[#f0f5ff] px-3 py-2 text-xs text-[#1d39c4]">
          <text>预计脚本耗点：{{ estimatedScriptPoints }} 点</text>
          <text v-if="availablePoints < estimatedScriptPoints" class="font-semibold text-[#cf1322]" @click="goRecharge">
            余额不足({{ availablePoints }}点) 去充值 →
          </text>
          <text v-else class="text-[#595959]">可用 {{ availablePoints }} 点</text>
        </view>

        <view class="flex items-center gap-2 text-xs text-[#595959]" @click="authorized = !authorized">
          <wd-tag :type="authorized ? 'success' : 'default'" plain>{{ authorized ? '✓ 已确认' : '未确认' }}</wd-tag>
          <text>我确认上传的商品图与参考视频拥有合法使用授权</text>
        </view>

        <wd-button type="primary" block :loading="creating" @click="handleCreate">
          提交生成营销脚本（约 {{ estimatedScriptPoints }} 点）
        </wd-button>
      </view>
    </wd-card>

    <!-- 我的成片项目列表（带缩略图） -->
    <view class="mt-2">
      <wd-card v-for="proj in projects" :key="proj.id">
        <view class="flex items-center gap-3" @click="openStudio(proj.id)">
          <image
            v-if="proj.coverUrl"
            :src="resolveMediaUrl(proj.coverUrl)"
            mode="aspectFill"
            class="h-14 w-14 shrink-0 rounded-lg bg-[#f0f0f0]"
          />
          <view v-else class="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#1677ff] text-xs font-bold text-white">
            AI
          </view>
          <view class="min-w-0 flex-1">
            <view class="truncate text-sm font-semibold text-[#141414]">{{ proj.title }}</view>
            <view class="mt-1 text-xs text-[#8c8c8c]">更新于 {{ proj.updateTime?.slice(0, 16) }}</view>
          </view>
          <wd-button size="small" type="primary" plain>进入</wd-button>
        </view>
      </wd-card>

      <view v-if="projects.length === 0" class="py-10 text-center text-xs text-[#8c8c8c]">
        暂无 AI 成片项目，上传 1 张商品图即可开始创作
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: 'AI 成片' } });
import { onShow } from '@dcloudio/uni-app';
import { ref, watch } from 'vue';
import {
  createAppAiProject,
  getAppAiOptions,
  getAppQuotaSummary,
  listAppAiProjects,
  listAppPlatforms,
  listAppProducts,
  quoteAppAi,
  type AppAiModel,
  type AppAiProject,
  type AppPlatformType
} from '@/api/mkt';
import { resolveMediaUrl } from '@/utils/mkt-helpers';
import { chooseImageFile, chooseVideoFile, uploadOssFile } from '@/utils/oss-file';

const DEFAULT_ANGLES = [
  { key: 'pain', name: '痛点直击' },
  { key: 'selling', name: '核心卖点' },
  { key: 'seeding', name: '好物种草' },
  { key: 'compare', name: '对比测评' },
  { key: 'unbox', name: '开箱体验' },
  { key: 'explore', name: '探店体验' }
];

const projects = ref<AppAiProject[]>([]);
const platforms = ref<AppPlatformType[]>([]);
const angleOptions = ref<Array<{ key: string; name: string }>>(DEFAULT_ANGLES);
const selectedPlatform = ref('');
const selectedAngles = ref<string[]>(['pain', 'selling']);
const textModels = ref<AppAiModel[]>([]);
const videoModels = ref<AppAiModel[]>([]);
const selectedTextModel = ref('');
const selectedVideoModel = ref('');
const prefillProductId = ref<number | undefined>(undefined);
const title = ref('');
const imageUrls = ref<string[]>([]);
const refVideoUrl = ref('');
const refVideoDuration = ref(0);
const description = ref('');
const authorized = ref(false);
const availablePoints = ref(0);
const estimatedScriptPoints = ref(10);
const uploading = ref(false);
const uploadingVideo = ref(false);
const creating = ref(false);

const toggleAngle = (key: string) => {
  if (selectedAngles.value.includes(key)) {
    if (selectedAngles.value.length > 1) {
      selectedAngles.value = selectedAngles.value.filter((k) => k !== key);
    }
  } else {
    selectedAngles.value = [...selectedAngles.value, key];
  }
};

const refreshQuote = async () => {
  try {
    const q = await quoteAppAi({
      angleCount: selectedAngles.value.length,
      hasRefVideo: Boolean(refVideoUrl.value),
      textModel: selectedTextModel.value || undefined,
      videoModel: selectedVideoModel.value || undefined
    });
    if (q?.scriptPoints !== undefined) {
      estimatedScriptPoints.value = q.scriptPoints;
    }
  } catch {
    // 保持默认估值
  }
};

watch([selectedAngles, refVideoUrl, selectedTextModel, selectedVideoModel], () => {
  void refreshQuote();
});

const loadList = async () => {
  try {
    const [projRes, pltRes, optRes, quotaRes] = await Promise.all([
      listAppAiProjects(1, 20),
      listAppPlatforms(),
      getAppAiOptions().catch(() => null),
      getAppQuotaSummary().catch(() => null)
    ]);
    projects.value = projRes?.rows ?? [];
    platforms.value = pltRes ?? [];
    if (optRes?.angles && optRes.angles.length > 0) {
      angleOptions.value = optRes.angles;
    }
    textModels.value = optRes?.textModels ?? [];
    videoModels.value = optRes?.videoModels ?? [];
    if (!selectedTextModel.value && textModels.value.length > 0) {
      selectedTextModel.value = textModels.value[0].modelKey;
    }
    if (!selectedVideoModel.value && videoModels.value.length > 0) {
      selectedVideoModel.value = videoModels.value[0].modelKey;
    }
    if (quotaRes) {
      availablePoints.value = quotaRes.availablePoints ?? 0;
    }
    if (!selectedPlatform.value && platforms.value.length > 0) {
      selectedPlatform.value = platforms.value[0].platformKey;
    }

    // 处理首页「拍照出片」带入的图片
    const quickPhoto = uni.getStorageSync('mkt_quick_photo_url');
    if (quickPhoto) {
      uni.removeStorageSync('mkt_quick_photo_url');
      if (!imageUrls.value.includes(quickPhoto) && imageUrls.value.length < 4) {
        imageUrls.value = [quickPhoto, ...imageUrls.value];
      }
      if (!title.value) {
        title.value = `快拍带货成片 ${new Date().toLocaleDateString('zh-CN')}`;
      }
    }

    // 处理商品库「带此商品去成片」预填
    const prefillId = uni.getStorageSync('mkt_prefill_product_id');
    if (prefillId) {
      uni.removeStorageSync('mkt_prefill_product_id');
      const prodRes = await listAppProducts(1, 50);
      const found = (prodRes?.rows ?? []).find((p) => String(p.id) === String(prefillId));
      if (found) {
        prefillProductId.value = found.id;
        title.value = `${found.title} · 带货成片`;
        imageUrls.value = found.coverUrl ? [found.coverUrl] : [];
        if (found.sellingPoints) description.value = found.sellingPoints;
      }
    }
    await refreshQuote();
  } catch {
    projects.value = [];
  }
};

const handleAddImage = async () => {
  if (uploading.value || imageUrls.value.length >= 4) return;
  uploading.value = true;
  try {
    const filePath = await chooseImageFile();
    if (!filePath) return;
    const oss = await uploadOssFile(filePath, 'mkt-product');
    if (oss.url) {
      imageUrls.value = [...imageUrls.value, oss.url];
      uni.showToast({ title: '商品图上传成功', icon: 'success' });
    }
  } finally {
    uploading.value = false;
  }
};

const handlePickRefVideo = async () => {
  uploadingVideo.value = true;
  try {
    const picked = await chooseVideoFile(15);
    if (!picked?.tempFilePath) return;
    if (!picked.duration || picked.duration <= 0) {
      uni.showToast({ title: '无法读取参考视频时长，请在真机相册选择 ≤15 秒视频', icon: 'none' });
      return;
    }
    if (picked.duration > 15) {
      uni.showToast({ title: `参考视频为 ${picked.duration} 秒，不能超过 15 秒`, icon: 'none' });
      return;
    }
    const oss = await uploadOssFile(picked.tempFilePath, 'mkt-ref-video');
    refVideoUrl.value = oss.url || '';
    refVideoDuration.value = Math.min(15, Math.ceil(picked.duration));
    uni.showToast({ title: '参考视频上传成功', icon: 'success' });
  } finally {
    uploadingVideo.value = false;
  }
};

const clearRefVideo = () => {
  refVideoUrl.value = '';
  refVideoDuration.value = 0;
};

const goRecharge = () => {
  uni.switchTab({ url: '/pages/mkt/mine/index' });
};

const handleCreate = async () => {
  if (!authorized.value) {
    uni.showToast({ title: '请先确认素材合法使用授权', icon: 'none' });
    return;
  }
  if (!title.value.trim()) {
    uni.showToast({ title: '请输入项目标题', icon: 'none' });
    return;
  }
  if (imageUrls.value.length === 0) {
    uni.showToast({ title: '请至少上传 1 张商品图', icon: 'none' });
    return;
  }
  if (!selectedPlatform.value) {
    uni.showToast({ title: '请选择投放平台', icon: 'none' });
    return;
  }
  creating.value = true;
  try {
    const id = await createAppAiProject({
      title: title.value.trim(),
      productId: prefillProductId.value,
      platform: selectedPlatform.value,
      angles: selectedAngles.value,
      productImages: imageUrls.value,
      refVideo: refVideoUrl.value || undefined,
      refVideoDurationSec: refVideoUrl.value ? refVideoDuration.value : undefined,
      description: description.value.trim() || undefined,
      textModel: selectedTextModel.value || undefined,
      videoModel: selectedVideoModel.value || undefined
    });
    title.value = '';
    imageUrls.value = [];
    refVideoUrl.value = '';
    refVideoDuration.value = 0;
    description.value = '';
    prefillProductId.value = undefined;
    uni.navigateTo({ url: `/pages/mkt/ai-video/studio?id=${id}` });
  } finally {
    creating.value = false;
  }
};

const openStudio = (id: number) => {
  uni.navigateTo({ url: `/pages/mkt/ai-video/studio?id=${id}` });
};

onShow(() => {
  void loadList();
});
</script>

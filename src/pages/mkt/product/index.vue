<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3">
    <wd-card title="快速建品（支持拍照传图 + 扫码填 item_id）">
      <view class="space-y-3">
        <!-- 商品类型与类目 -->
        <view class="flex items-center justify-between gap-2">
          <view class="flex gap-1.5">
            <wd-tag
              :type="productType === 'goods' ? 'primary' : 'default'"
              :plain="productType !== 'goods'"
              round
              @click="productType = 'goods'"
            >
              实物商品
            </wd-tag>
            <wd-tag
              :type="productType === 'group_deal' ? 'primary' : 'default'"
              :plain="productType !== 'group_deal'"
              round
              @click="productType = 'group_deal'"
            >
              团购套餐
            </wd-tag>
          </view>
        </view>

        <view class="flex flex-wrap gap-1.5">
          <wd-tag
            v-for="cat in CATEGORY_OPTIONS"
            :key="cat.value"
            :type="category === cat.value ? 'primary' : 'default'"
            :plain="category !== cat.value"
            round
            @click="category = cat.value"
          >
            {{ cat.label }}
          </wd-tag>
        </view>

        <!-- 商品主图上传 -->
        <view class="flex items-center gap-3 rounded-xl border border-dashed border-[#d9d9d9] bg-[#fafafa] p-3">
          <image
            v-if="coverUrl"
            :src="resolveMediaUrl(coverUrl)"
            mode="aspectFill"
            class="h-16 w-16 shrink-0 rounded-lg bg-white"
          />
          <view v-else class="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#e6f4ff] text-xs text-[#1677ff]">
            商品图
          </view>
          <view class="flex-1 space-y-1.5">
            <view class="text-xs text-[#595959]">{{ coverUrl ? '已上传主图（将自动带入 AI 成片）' : '上传主图后，一键带品去成片可直接出片' }}</view>
            <wd-button size="small" plain :loading="uploadingCover" @click="handleUploadCover">
              {{ coverUrl ? '更换主图' : '拍照 / 相册传主图' }}
            </wd-button>
          </view>
        </view>

        <wd-input v-model="title" clearable placeholder="请输入商品标题（必填）" />

        <view class="grid grid-cols-2 gap-2">
          <wd-input v-model="priceYuan" clearable type="digit" placeholder="售价（元，选填）" />
          <wd-input v-model="sellingPoints" clearable placeholder="核心卖点（选填）" />
        </view>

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
            <wd-input v-model="itemId" clearable placeholder="目标平台商品 item_id（挂小黄车主键）" />
          </view>
          <wd-button size="small" plain @click="handleScan">扫码</wd-button>
        </view>

        <wd-button type="primary" block :loading="saving" @click="handleCreate">保存商品</wd-button>
      </view>
    </wd-card>

    <view class="mt-2">
      <wd-card v-for="item in rows" :key="item.id">
        <view class="flex gap-3 pb-2">
          <image
            v-if="item.coverUrl"
            :src="resolveMediaUrl(item.coverUrl)"
            mode="aspectFill"
            class="h-16 w-16 shrink-0 rounded-lg bg-[#f0f0f0]"
          />
          <view v-else class="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#f0f0f0] text-xs text-[#8c8c8c]">
            无图
          </view>
          <view class="min-w-0 flex-1 space-y-1.5">
            <view class="truncate text-sm font-semibold text-[#141414]">{{ item.title }}</view>
            <view class="flex items-center gap-2 text-xs text-[#8c8c8c]">
              <text>{{ item.productType === 'group_deal' ? '团购套餐' : '实物商品' }}</text>
              <text v-if="item.price !== undefined" class="font-semibold text-[#fa541c]">
                ¥{{ (item.price / 100).toFixed(2) }}
              </text>
            </view>
            <view class="flex flex-wrap gap-1">
              <wd-tag v-for="l in item.links" :key="l.platform" :type="l.itemId ? 'success' : 'warning'" plain>
                {{ l.platform }}: {{ l.itemId || '未填' }}
              </wd-tag>
              <text v-if="!item.links || item.links.length === 0" class="text-xs text-[#8c8c8c]">未填平台挂车 ID</text>
            </view>
          </view>
        </view>
        <template #footer>
          <view class="flex justify-end">
            <wd-button size="small" type="primary" plain @click="goAiVideo(item.id)">带此商品去成片</wd-button>
          </view>
        </template>
      </wd-card>

      <view v-if="rows.length === 0" class="py-10 text-center text-xs text-[#8c8c8c]">暂无商品，请在上方快速建品</view>
    </view>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '商品库' } });
import { onShow } from '@dcloudio/uni-app';
import { ref } from 'vue';
import { createAppProduct, listAppPlatforms, listAppProducts, type AppPlatformType, type AppProduct } from '@/api/mkt';
import { CATEGORY_OPTIONS, resolveMediaUrl } from '@/utils/mkt-helpers';
import { chooseImageFile, uploadOssFile } from '@/utils/oss-file';

const rows = ref<AppProduct[]>([]);
const platforms = ref<AppPlatformType[]>([]);
const selectedPlatform = ref('');
const productType = ref<'goods' | 'group_deal'>('goods');
const category = ref('other');
const title = ref('');
const coverUrl = ref('');
const priceYuan = ref('');
const sellingPoints = ref('');
const itemId = ref('');
const uploadingCover = ref(false);
const saving = ref(false);

const loadList = async () => {
  try {
    const [prodRes, pltRes] = await Promise.all([listAppProducts(1, 30), listAppPlatforms()]);
    rows.value = prodRes?.rows ?? [];
    platforms.value = pltRes ?? [];
    if (!selectedPlatform.value && platforms.value.length > 0) {
      selectedPlatform.value = platforms.value[0].platformKey;
    }
  } catch {
    rows.value = [];
  }
};

const handleUploadCover = async () => {
  uploadingCover.value = true;
  try {
    const filePath = await chooseImageFile();
    if (!filePath) return;
    const oss = await uploadOssFile(filePath, 'mkt-product');
    coverUrl.value = oss.url || '';
    uni.showToast({ title: '主图上传成功', icon: 'success' });
  } finally {
    uploadingCover.value = false;
  }
};

const handleScan = () => {
  uni.scanCode({
    success: (res) => {
      itemId.value = res.result;
    }
  });
};

const handleCreate = async () => {
  if (!title.value.trim()) {
    uni.showToast({ title: '请输入商品标题', icon: 'none' });
    return;
  }
  if (itemId.value.trim() && !selectedPlatform.value) {
    uni.showToast({ title: '请先选择投放平台', icon: 'none' });
    return;
  }
  saving.value = true;
  try {
    const parsedPrice = priceYuan.value.trim() ? Math.round(Number(priceYuan.value) * 100) : undefined;
    await createAppProduct({
      productType: productType.value,
      category: category.value,
      title: title.value.trim(),
      coverUrl: coverUrl.value.trim(),
      images: coverUrl.value.trim() ? [coverUrl.value.trim()] : [],
      price: Number.isFinite(parsedPrice) ? parsedPrice : undefined,
      sellingPoints: sellingPoints.value.trim(),
      links: itemId.value.trim()
        ? [{ platform: selectedPlatform.value, itemId: itemId.value.trim(), url: '', shopId: '', extra: {} }]
        : []
    });
    title.value = '';
    coverUrl.value = '';
    priceYuan.value = '';
    sellingPoints.value = '';
    itemId.value = '';
    uni.showToast({ title: '商品已保存', icon: 'success' });
    await loadList();
  } finally {
    saving.value = false;
  }
};

const goAiVideo = (productId: number) => {
  uni.setStorageSync('mkt_prefill_product_id', String(productId));
  uni.switchTab({ url: '/pages/mkt/ai-video/index' });
};

onShow(() => {
  void loadList();
});
</script>

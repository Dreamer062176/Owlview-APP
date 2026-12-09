<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3">
    <wd-card title="快速建品（支持扫码填 item_id）">
      <view class="space-y-3">
        <wd-input v-model="title" clearable placeholder="请输入商品标题" />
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
            <wd-input v-model="itemId" clearable placeholder="目标平台商品 item_id" />
          </view>
          <wd-button size="small" plain @click="handleScan">扫码</wd-button>
        </view>
        <wd-button type="primary" block :loading="saving" @click="handleCreate">保存商品</wd-button>
      </view>
    </wd-card>

    <view class="mt-2">
      <wd-card v-for="item in rows" :key="item.id" :title="item.title">
        <view class="flex flex-wrap gap-1.5 pb-2">
          <wd-tag v-for="l in item.links" :key="l.platform" :type="l.itemId ? 'success' : 'warning'" plain>
            {{ l.platform }}: {{ l.itemId || '未填' }}
          </wd-tag>
          <text v-if="!item.links || item.links.length === 0" class="text-xs text-[#8c8c8c]">未填平台挂车 ID</text>
        </view>
        <template #footer>
          <wd-button size="small" type="primary" plain @click="goAiVideo(item.id)">带此商品去成片</wd-button>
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

const rows = ref<AppProduct[]>([]);
const platforms = ref<AppPlatformType[]>([]);
const selectedPlatform = ref('');
const title = ref('');
const itemId = ref('');
const saving = ref(false);

const loadList = async () => {
  try {
    const [prodRes, pltRes] = await Promise.all([listAppProducts(1, 20), listAppPlatforms()]);
    rows.value = prodRes?.rows ?? [];
    platforms.value = pltRes ?? [];
    if (!selectedPlatform.value && platforms.value.length > 0) {
      selectedPlatform.value = platforms.value[0].platformKey;
    }
  } catch {
    rows.value = [];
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
    await createAppProduct({
      productType: 'goods',
      category: 'other',
      title: title.value.trim(),
      links: itemId.value.trim()
        ? [{ platform: selectedPlatform.value, itemId: itemId.value.trim(), url: '', shopId: '', extra: {} }]
        : []
    });
    title.value = '';
    itemId.value = '';
    uni.showToast({ title: '已保存', icon: 'success' });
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

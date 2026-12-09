<route lang="jsonc">
{
  "style": {
    "navigationBarTitleText": "商品库"
  }
}
</route>

<template>
  <view class="p-4 space-y-4">
    <view class="rounded-xl bg-white p-4 shadow-sm space-y-3">
      <view class="text-sm font-semibold">快速建品（支持扫码填平台 item_id）</view>
      <input v-model="title" class="w-full rounded border px-3 py-2 text-sm" placeholder="商品标题" />
      <view class="flex items-center gap-2">
        <input v-model="itemId" class="flex-1 rounded border px-3 py-2 text-sm" placeholder="抖音/平台 item_id" />
        <button size="mini" @click="handleScan">扫码</button>
      </view>
      <button type="primary" size="mini" :loading="saving" @click="handleCreate">保存商品</button>
    </view>

    <view class="space-y-3">
      <view v-for="item in rows" :key="item.id" class="rounded-xl bg-white p-4 shadow-sm">
        <view class="flex items-center justify-between">
          <text class="font-medium text-sm">{{ item.title }}</text>
          <button size="mini" type="primary" plain @click="goAiVideo(item.id)">去成片</button>
        </view>
        <view class="mt-2 text-xs text-gray-500">
          {{ item.links.map((l) => `${l.platform}:${l.itemId || '未填'}`).join(' | ') || '未填平台 ID' }}
        </view>
      </view>
      <view v-if="rows.length === 0" class="py-8 text-center text-xs text-gray-400">
        暂无商品，请先上方快速建品并填写 item_id
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { ref } from 'vue';
import { createAppProduct, listAppProducts, type AppProduct } from '@/api/mkt';

const rows = ref<AppProduct[]>([]);
const title = ref('');
const itemId = ref('');
const saving = ref(false);

const loadList = async () => {
  try {
    const res = await listAppProducts(1, 20);
    rows.value = res?.rows ?? [];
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
  saving.value = true;
  try {
    await createAppProduct({
      productType: 'goods',
      category: 'other',
      title: title.value.trim(),
      links: itemId.value.trim() ? [{ platform: 'douyin', itemId: itemId.value.trim(), url: '', shopId: '', extra: {} }] : []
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

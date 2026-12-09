<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-10 pt-3 space-y-3">
    <wd-card title="AI 生成平台带货文案（四段结构 + 合规扫描）">
      <view class="space-y-3">
        <view v-if="platforms.length > 0" class="space-y-1">
          <view class="text-xs text-[#595959]">目标平台</view>
          <view class="flex flex-wrap gap-1.5">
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
        </view>

        <view v-if="products.length > 0" class="space-y-1">
          <view class="text-xs text-[#595959]">关联商品（选填）</view>
          <view class="flex flex-wrap gap-1.5">
            <wd-tag
              v-for="p in products.slice(0, 8)"
              :key="p.id"
              :type="selectedProductId === p.id ? 'primary' : 'default'"
              :plain="selectedProductId !== p.id"
              round
              @click="selectedProductId = selectedProductId === p.id ? undefined : p.id"
            >
              {{ p.title }}
            </wd-tag>
          </view>
        </view>

        <wd-textarea v-model="hint" placeholder="补充卖点、促销信息或人群要求（选填）" :maxlength="300" show-word-limit />

        <wd-button type="primary" block :loading="generating" @click="handleGenerate">
          AI 一键生成四段文案
        </wd-button>
      </view>
    </wd-card>

    <!-- 广告法极限词 / 功效词命中标红预警 -->
    <view v-if="hits.length > 0" class="mx-3 rounded-xl border border-[#ffccc7] bg-[#fff2f0] p-3 text-xs space-y-1.5">
      <view class="font-semibold text-[#cf1322]">命中 {{ hits.length }} 处合规风险词（建议改写后再发布）</view>
      <view class="flex flex-wrap gap-1.5">
        <wd-tag v-for="(h, i) in hits" :key="i" type="danger" plain>{{ h.word }} · {{ h.reason }}</wd-tag>
      </view>
    </view>

    <wd-card title="四段文案结果（可手改并重扫）">
      <view class="space-y-2.5">
        <wd-input v-model="copyForm.title" label="标题" placeholder="爆款标题" />
        <wd-textarea v-model="copyForm.body" placeholder="正文内容" :maxlength="1000" />
        <wd-input v-model="copyForm.hashtags" label="话题" placeholder="#好物推荐 #源头工厂" />
        <wd-textarea v-model="copyForm.voiceover" placeholder="口播稿（可直接用于成片）" :maxlength="1000" />
      </view>
      <template #footer>
        <view class="flex flex-wrap justify-end gap-2">
          <wd-button size="small" plain :loading="scanning" @click="handleScan">合规重扫</wd-button>
          <wd-button size="small" plain @click="handleCopyAll">复制全文</wd-button>
          <wd-button size="small" type="primary" :loading="saving" @click="handleSave">存入作品库</wd-button>
        </view>
      </template>
    </wd-card>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '平台文案' } });
import { onShow } from '@dcloudio/uni-app';
import { reactive, ref } from 'vue';
import {
  generateAppCopy,
  listAppPlatforms,
  listAppProducts,
  saveAppCopy,
  scanAppCopyText,
  type AppComplianceHit,
  type AppPlatformType,
  type AppProduct
} from '@/api/mkt';

const platforms = ref<AppPlatformType[]>([]);
const products = ref<AppProduct[]>([]);
const selectedPlatform = ref('');
const selectedProductId = ref<number | undefined>(undefined);
const hint = ref('');
const hits = ref<AppComplianceHit[]>([]);
const generating = ref(false);
const scanning = ref(false);
const saving = ref(false);

const copyForm = reactive({
  title: '',
  body: '',
  hashtags: '',
  voiceover: ''
});

const handleGenerate = async () => {
  if (!selectedPlatform.value) {
    uni.showToast({ title: '请选择目标平台', icon: 'none' });
    return;
  }
  generating.value = true;
  try {
    const res = await generateAppCopy({
      productId: selectedProductId.value,
      platform: selectedPlatform.value,
      hint: hint.value.trim() || undefined
    });
    copyForm.title = res.title || '';
    copyForm.body = res.body || '';
    copyForm.hashtags = res.hashtags || '';
    copyForm.voiceover = res.voiceover || '';
    hits.value = res.flags ?? [];
    uni.showToast({ title: '文案已生成', icon: 'success' });
  } finally {
    generating.value = false;
  }
};

const handleScan = async () => {
  const fullText = [copyForm.title, copyForm.body, copyForm.hashtags, copyForm.voiceover].join('\n');
  if (!fullText.trim()) {
    uni.showToast({ title: '请先输入或生成文案', icon: 'none' });
    return;
  }
  scanning.value = true;
  try {
    hits.value = (await scanAppCopyText(selectedPlatform.value || 'douyin', fullText)) ?? [];
    uni.showToast({
      title: hits.value.length > 0 ? `命中 ${hits.value.length} 处风险词` : '合规扫描通过',
      icon: hits.value.length > 0 ? 'none' : 'success'
    });
  } finally {
    scanning.value = false;
  }
};

const handleCopyAll = () => {
  const text = [copyForm.title, copyForm.body, copyForm.hashtags, copyForm.voiceover].filter(Boolean).join('\n\n');
  if (!text) return;
  uni.setClipboardData({
    data: text,
    success: () => uni.showToast({ title: '已复制全文', icon: 'success' })
  });
};

const handleSave = async () => {
  if (!copyForm.title.trim() && !copyForm.body.trim()) {
    uni.showToast({ title: '请先生成或填写文案', icon: 'none' });
    return;
  }
  saving.value = true;
  try {
    await saveAppCopy({
      productId: selectedProductId.value,
      platform: selectedPlatform.value || 'douyin',
      ...copyForm
    });
    uni.showToast({ title: '已保存到作品库', icon: 'success' });
  } finally {
    saving.value = false;
  }
};

onShow(async () => {
  const [plts, prods] = await Promise.all([
    listAppPlatforms().catch(() => []),
    listAppProducts(1, 20).catch(() => null)
  ]);
  platforms.value = plts ?? [];
  products.value = prods?.rows ?? [];
  if (!selectedPlatform.value && platforms.value.length > 0) {
    selectedPlatform.value = platforms.value[0].platformKey;
  }
});
</script>

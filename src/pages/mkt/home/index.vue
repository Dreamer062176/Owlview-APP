<route lang="jsonc">
{
  "style": {
    "navigationBarTitleText": "Owlview 营销"
  }
}
</route>

<template>
  <view class="p-4 space-y-4">
    <view class="rounded-xl bg-white p-4 shadow-sm">
      <view class="text-xs text-gray-500">本产品可用额度点</view>
      <view class="mt-1 flex items-baseline justify-between">
        <text class="text-3xl font-bold text-blue-600">{{ summary.availablePoints }}</text>
        <text class="text-xs text-gray-400">冻结中 {{ summary.frozenPoints }} 点</text>
      </view>
    </view>

    <view class="rounded-xl bg-white p-4 shadow-sm">
      <view class="mb-3 text-sm font-semibold">工作台快捷入口</view>
      <view class="grid grid-cols-3 gap-3 text-center">
        <view class="rounded-lg bg-slate-50 p-3" @click="switchTo('/pages/mkt/product/index')">
          <view class="text-sm font-medium">商品货盘</view>
          <view class="mt-1 text-xs text-gray-400">扫码填 ID</view>
        </view>
        <view class="rounded-lg bg-slate-50 p-3" @click="switchTo('/pages/mkt/ai-video/index')">
          <view class="text-sm font-medium">AI 成片</view>
          <view class="mt-1 text-xs text-gray-400">四环节出片</view>
        </view>
        <view class="rounded-lg bg-slate-50 p-3" @click="switchTo('/pages/mkt/publish/index')">
          <view class="text-sm font-medium">直发挂车</view>
          <view class="mt-1 text-xs text-gray-400">分享降级</view>
        </view>
        <view class="rounded-lg bg-slate-50 p-3" @click="navigateTo('/pages/mkt/template/index')">
          <view class="text-sm font-medium">模板成片</view>
          <view class="mt-1 text-xs text-gray-400">现场录音</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { reactive } from 'vue';
import { getAppQuotaSummary, type AppQuotaSummary } from '@/api/mkt';

const summary = reactive<AppQuotaSummary>({
  availablePoints: 0,
  frozenPoints: 0,
  totalRecharged: 0,
  totalConsumed: 0
});

const switchTo = (url: string) => {
  uni.switchTab({ url });
};

const navigateTo = (url: string) => {
  uni.navigateTo({ url });
};

onShow(async () => {
  try {
    const data = await getAppQuotaSummary();
    if (data) Object.assign(summary, data);
  } catch {
    // 未登录时由全局拦截器跳转登录
  }
});
</script>

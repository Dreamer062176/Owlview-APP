<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3">
    <!-- 顶部额度总览卡片（AntD 拂晓蓝） -->
    <view class="mx-3 mb-3 rounded-xl bg-gradient-to-r from-[#1677ff] to-[#4096ff] p-4 text-white shadow-sm">
      <view class="flex items-center justify-between text-xs opacity-85">
        <text>{{ appTitle }} · 可用额度点</text>
        <text>冻结中 {{ summary.frozenPoints }} 点</text>
      </view>
      <view class="mt-2 flex items-baseline justify-between">
        <text class="text-3xl font-bold tracking-tight">{{ summary.availablePoints }}</text>
        <text class="text-xs opacity-85">累计实扣 {{ summary.totalConsumed }} 点</text>
      </view>
    </view>

    <!-- 快捷工作台入口 -->
    <wd-card title="主闭环快捷入口">
      <view class="grid grid-cols-2 gap-2.5 pb-1">
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="switchTo('/pages/mkt/product/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">商品货盘</text>
            <wd-tag type="primary" plain size="small">STEP 1</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">扫码填平台 item_id</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="switchTo('/pages/mkt/ai-video/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">AI 成片</text>
            <wd-tag type="primary" plain size="small">STEP 2</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">四环节脚本与视频</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="switchTo('/pages/mkt/publish/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">直发挂车</text>
            <wd-tag type="success" plain size="small">STEP 3</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">直发或分享降级</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/template/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">模板成片</text>
            <wd-tag type="warning" plain size="small">录音</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">现场口播 ffmpeg 渲染</view>
        </view>
      </view>
    </wd-card>
  </view>
</template>

<script setup lang="ts">
definePage({ type: 'home', style: { navigationBarTitleText: '首页' } });
import { onShow } from '@dcloudio/uni-app';
import { reactive } from 'vue';
import { getAppQuotaSummary, type AppQuotaSummary } from '@/api/mkt';

const appTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';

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
  uni.setNavigationBarTitle({ title: appTitle });
  try {
    const data = await getAppQuotaSummary();
    if (data) Object.assign(summary, data);
  } catch {
    // 未登录时由全局拦截器跳转登录
  }
});
</script>

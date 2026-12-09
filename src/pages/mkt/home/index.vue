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
        <view class="flex items-center gap-2">
          <text class="text-xs opacity-85">累计实扣 {{ summary.totalConsumed }} 点</text>
          <text
            class="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium"
            @click="switchTo('/pages/mkt/mine/index')"
          >
            充值
          </text>
        </view>
      </view>
    </view>

    <!-- 低余额预警横幅 -->
    <view
      v-if="loaded && summary.availablePoints < 50"
      class="mx-3 mb-3 flex items-center justify-between rounded-xl border border-[#ffe58f] bg-[#fffbe6] px-3.5 py-2.5 text-xs text-[#ad6800]"
      @click="switchTo('/pages/mkt/mine/index')"
    >
      <text>当前可用额度低于 50 点，建议及时充值以免影响出片</text>
      <text class="shrink-0 font-semibold text-[#1677ff]">去充值 →</text>
    </view>

    <!-- 移动原生第一 CTA：拍照出片短路径（免建品直接传图出片） -->
    <view class="mx-3 mb-3">
      <wd-button type="primary" block size="large" :loading="quickShooting" @click="handleQuickPhotoToVideo">
        拍照 / 选图直接出片（免建品）
      </wd-button>
    </view>

    <!-- 今日待办（高频动作优先：待发布/待挂车 + 失败待重试） -->
    <wd-card title="今日待办">
      <view class="grid grid-cols-2 gap-2.5 pb-1">
        <view
          class="rounded-lg border border-[#ffe58f] bg-[#fffbe6] p-3"
          @click="switchTo('/pages/mkt/publish/index')"
        >
          <view class="text-xs text-[#ad6800]">待发布 / 待挂车</view>
          <view class="mt-1 text-xl font-bold text-[#d46b08]">{{ todoStats.pendingPublish }}</view>
        </view>
        <view
          class="rounded-lg border border-[#ffccc7] bg-[#fff2f0] p-3"
          @click="switchTo('/pages/mkt/publish/index')"
        >
          <view class="text-xs text-[#cf1322]">失败待重试</view>
          <view class="mt-1 text-xl font-bold text-[#cf1322]">{{ todoStats.failedCount }}</view>
        </view>
      </view>
    </wd-card>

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
          <view class="mt-1 text-xs text-[#8c8c8c]">传图 + 扫码填 item_id</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="switchTo('/pages/mkt/ai-video/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">AI 成片</text>
            <wd-tag type="primary" plain size="small">STEP 2</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">多图 + 四环节成片</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="switchTo('/pages/mkt/publish/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">直发挂车</text>
            <wd-tag type="success" plain size="small">STEP 3</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">存相册/复制/标记挂车</view>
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
    <!-- 创作与运营支撑宫格（6 宫格补全 M2 支撑能力） -->
    <wd-card title="创作工坊与复盘">
      <view class="grid grid-cols-3 gap-2 pb-1 text-center">
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] py-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/copy/index')"
        >
          <view class="text-sm font-semibold text-[#141414]">平台文案</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">四段+合规扫</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] py-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/template/index')"
        >
          <view class="text-sm font-semibold text-[#141414]">模板成片</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">录音口播</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] py-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/tool/index')"
        >
          <view class="text-sm font-semibold text-[#141414]">工具箱</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">备图备片</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] py-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/asset/index')"
        >
          <view class="text-sm font-semibold text-[#141414]">作品库</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">相册/看稿</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] py-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/dashboard/index')"
        >
          <view class="text-sm font-semibold text-[#141414]">数据看板</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">播放/成交</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] py-3 active:bg-[#e6f4ff]"
          @click="switchTo('/pages/mkt/mine/index')"
        >
          <view class="text-sm font-semibold text-[#141414]">额度充值</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">套餐/订单</view>
        </view>
      </view>
    </wd-card>
  </view>
</template>

<script setup lang="ts">
definePage({ type: 'home', style: { navigationBarTitleText: '首页' } });
import { onShow } from '@dcloudio/uni-app';
import { reactive, ref } from 'vue';
import { getAppQuotaSummary, listAppPublishJobs, type AppQuotaSummary } from '@/api/mkt';
import { chooseImageFile, uploadOssFile } from '@/utils/oss-file';

const appTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const loaded = ref(false);
const quickShooting = ref(false);

const summary = reactive<AppQuotaSummary>({
  availablePoints: 0,
  frozenPoints: 0,
  totalRecharged: 0,
  totalConsumed: 0
});

const todoStats = reactive({
  pendingPublish: 0,
  failedCount: 0
});

const switchTo = (url: string) => {
  uni.switchTab({ url });
};

const navigateTo = (url: string) => {
  uni.navigateTo({ url });
};

const handleQuickPhotoToVideo = async () => {
  quickShooting.value = true;
  try {
    const filePath = await chooseImageFile();
    if (!filePath) return;
    const oss = await uploadOssFile(filePath, 'mkt-product');
    if (oss.url) {
      uni.setStorageSync('mkt_quick_photo_url', oss.url);
      uni.switchTab({ url: '/pages/mkt/ai-video/index' });
    }
  } finally {
    quickShooting.value = false;
  }
};

onShow(async () => {
  uni.setNavigationBarTitle({ title: appTitle });
  try {
    const [data, pubPage] = await Promise.all([
      getAppQuotaSummary(),
      listAppPublishJobs(1, 50).catch(() => null)
    ]);
    if (data) Object.assign(summary, data);
    loaded.value = true;
    const rows = pubPage?.rows ?? [];
    todoStats.failedCount = rows.filter((j) => j.status === 'failed' || j.cartStatus === 'failed').length;
    todoStats.pendingPublish = rows.filter(
      (j) =>
        j.status === 'pending_api' ||
        j.status === 'exported' ||
        (j.status === 'published' && j.cartStatus === 'pending')
    ).length;
  } catch {
    // 未登录时由全局拦截器跳转登录
  }
});
</script>

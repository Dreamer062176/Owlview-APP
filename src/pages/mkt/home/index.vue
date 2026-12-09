<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3">
    <!-- 1. 顶部额度总览卡片（AntD 拂晓蓝） -->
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

    <!-- 第一 CTA：移动原生拍照出片短路径（免建品直接出片） -->
    <view class="mx-3 mb-3">
      <wd-button type="primary" block size="large" :loading="quickShooting" @click="handleQuickPhotoToVideo">
        拍照 / 选图直接出片（免建品）
      </wd-button>
    </view>

    <!-- 2. 今日待办（高频动作优先：待发布/待挂车 + 失败待重试） -->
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

    <!-- 3. 创作工坊（仅放不在底栏的 4 个高频工具，清爽 2x2 无重复） -->
    <wd-card title="创作工坊">
      <view class="grid grid-cols-2 gap-2.5 pb-1">
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/copy/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">平台文案</text>
            <wd-tag type="primary" plain size="small">合规扫</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">四段带货文案生成</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/template/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">模板成片</text>
            <wd-tag type="warning" plain size="small">录音</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">现场口播日更渲染</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/tool/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">创意工具箱</text>
            <wd-tag type="primary" plain size="small">图/文生</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">商品场景图与镜头素材</view>
        </view>
        <view
          class="rounded-lg border border-[#f0f0f0] bg-[#fafafa] p-3 active:bg-[#e6f4ff]"
          @click="navigateTo('/pages/mkt/asset/index')"
        >
          <view class="flex items-center justify-between">
            <text class="text-sm font-semibold text-[#141414]">作品库</text>
            <wd-tag type="success" plain size="small">看稿</wd-tag>
          </view>
          <view class="mt-1 text-xs text-[#8c8c8c]">存相册与免登录分享</view>
        </view>
      </view>
    </wd-card>

    <!-- 4. 经营数据概览（直接展示真实指标，点击整卡进入完整数据看板） -->
    <wd-card title="经营数据概览">
      <view
        class="grid grid-cols-3 gap-2 rounded-lg bg-[#fafafa] p-3 text-center active:bg-[#e6f4ff]"
        @click="navigateTo('/pages/mkt/dashboard/index')"
      >
        <view>
          <view class="text-lg font-bold text-[#1677ff]">{{ overview.aiProjectCount + overview.renderJobCount }}</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">累计成片</view>
        </view>
        <view>
          <view class="text-lg font-bold text-[#d46b08]">{{ overview.totalPlays }}</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">累计播放</view>
        </view>
        <view>
          <view class="text-lg font-bold text-[#389e0d]">¥{{ ((overview.totalGmvFen || 0) / 100).toFixed(0) }}</view>
          <view class="mt-0.5 text-[11px] text-[#8c8c8c]">累计成交</view>
        </view>
      </view>
      <template #footer>
        <view class="flex items-center justify-between text-xs text-[#8c8c8c]" @click="navigateTo('/pages/mkt/dashboard/index')">
          <text>已发布 {{ overview.publishedCount }} · 已挂车 {{ overview.cartAttachedCount }}</text>
          <text class="font-medium text-[#1677ff]">查看完整看板 →</text>
        </view>
      </template>
    </wd-card>
  </view>
</template>

<script setup lang="ts">
definePage({ type: 'home', style: { navigationBarTitleText: '首页' } });
import { onShow } from '@dcloudio/uni-app';
import { reactive, ref } from 'vue';
import {
  getAppDashboardOverview,
  getAppQuotaSummary,
  listAppPublishJobs,
  type AppDashboardOverview,
  type AppQuotaSummary
} from '@/api/mkt';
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

const overview = reactive<AppDashboardOverview>({
  aiProjectCount: 0,
  renderJobCount: 0,
  totalPublishCount: 0,
  publishedCount: 0,
  cartAttachedCount: 0,
  availablePoints: 0,
  totalConsumedPoints: 0,
  totalPlays: 0,
  totalCartClicks: 0,
  totalGmvFen: 0,
  insightsAvailable: false,
  insightsReason: ''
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
    const [data, pubPage, dash] = await Promise.all([
      getAppQuotaSummary(),
      listAppPublishJobs(1, 50).catch(() => null),
      getAppDashboardOverview().catch(() => null)
    ]);
    if (data) Object.assign(summary, data);
    if (dash) Object.assign(overview, dash);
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

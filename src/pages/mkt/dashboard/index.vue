<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-10 pt-3 space-y-3">
    <wd-card title="经营核心指标">
      <view class="grid grid-cols-2 gap-2.5">
        <view class="rounded-xl bg-[#f0f5ff] p-3">
          <view class="text-xs text-[#595959]">AI 成片 / 模板成片</view>
          <view class="mt-1 text-xl font-bold text-[#1677ff]">
            {{ data.aiProjectCount }} / {{ data.renderJobCount }}
          </view>
        </view>
        <view class="rounded-xl bg-[#f6ffed] p-3">
          <view class="text-xs text-[#595959]">已发布 / 已挂车</view>
          <view class="mt-1 text-xl font-bold text-[#389e0d]">
            {{ data.publishedCount }} / {{ data.cartAttachedCount }}
          </view>
        </view>
        <view class="rounded-xl bg-[#fff7e6] p-3">
          <view class="text-xs text-[#595959]">累计播放量</view>
          <view class="mt-1 text-xl font-bold text-[#d46b08]">{{ data.totalPlays }}</view>
        </view>
        <view class="rounded-xl bg-[#fff1f0] p-3">
          <view class="text-xs text-[#595959]">累计成交额</view>
          <view class="mt-1 text-xl font-bold text-[#cf1322]">
            ¥{{ ((data.totalGmvFen || 0) / 100).toFixed(2) }}
          </view>
        </view>
      </view>
    </wd-card>

    <wd-card title="挂车转化与额度消耗">
      <view class="space-y-2 text-xs text-[#595959]">
        <view class="flex justify-between border-b border-[#f5f5f5] pb-2">
          <text>小黄车总点击</text>
          <text class="font-semibold text-[#141414]">{{ data.totalCartClicks }}</text>
        </view>
        <view class="flex justify-between border-b border-[#f5f5f5] pb-2">
          <text>挂车完成率</text>
          <text class="font-semibold text-[#389e0d]">{{ cartRate }}%</text>
        </view>
        <view class="flex justify-between border-b border-[#f5f5f5] pb-2">
          <text>当前可用额度</text>
          <text class="font-semibold text-[#1677ff]">{{ data.availablePoints }} 点</text>
        </view>
        <view class="flex justify-between">
          <text>累计实扣点数</text>
          <text class="font-semibold text-[#141414]">{{ data.totalConsumedPoints }} 点</text>
        </view>
      </view>
    </wd-card>

    <view v-if="!data.insightsAvailable" class="mx-3 rounded-xl bg-white p-3.5 text-xs text-[#8c8c8c]">
      提示：{{ data.insightsReason || '官方效果回流接口申请中' }}。可在「发布中心 → 回填效果」手动录入播放与成交数据，看板将实时汇总。
    </view>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '数据看板' } });
import { onShow } from '@dcloudio/uni-app';
import { computed, reactive } from 'vue';
import { getAppDashboardOverview, type AppDashboardOverview } from '@/api/mkt';

const data = reactive<AppDashboardOverview>({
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

const cartRate = computed(() => {
  if (!data.publishedCount) return 0;
  return Math.min(100, Math.round((data.cartAttachedCount * 100) / data.publishedCount));
});

onShow(async () => {
  const res = await getAppDashboardOverview().catch(() => null);
  if (res) Object.assign(data, res);
});
</script>

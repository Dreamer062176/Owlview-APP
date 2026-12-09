<route lang="jsonc">
{
  "style": {
    "navigationBarTitleText": "我的"
  }
}
</route>

<template>
  <view class="p-4 space-y-4">
    <view class="rounded-xl bg-white p-4 shadow-sm">
      <view class="text-sm font-semibold">Owlview 营销商家账号</view>
      <view class="mt-2 flex items-center justify-between text-xs text-gray-500">
        <text>可用额度点：{{ summary.availablePoints }}</text>
        <text>累计实扣：{{ summary.totalConsumed }}</text>
      </view>
    </view>

    <view class="rounded-xl bg-white p-4 shadow-sm space-y-3 text-sm">
      <view class="flex items-center justify-between border-b pb-2">
        <text>抖音等官方平台绑定</text>
        <text class="text-xs text-orange-500">官方接口申请中</text>
      </view>
      <view class="flex items-center justify-between border-b pb-2">
        <text>团队与额度上限</text>
        <text class="text-xs text-gray-400">同后端租户同步</text>
      </view>
      <view class="flex items-center justify-between">
        <text>品牌套装</text>
        <text class="text-xs text-gray-400">同后端租户同步</text>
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

onShow(async () => {
  try {
    const data = await getAppQuotaSummary();
    if (data) Object.assign(summary, data);
  } catch {
    // 忽略未登录状态
  }
});
</script>

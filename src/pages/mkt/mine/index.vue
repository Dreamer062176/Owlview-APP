<template>
  <view class="min-h-screen bg-[#f5f5f5] pb-20 pt-3 space-y-3">
    <wd-card :title="accountCardTitle">
      <view class="grid grid-cols-3 gap-2 rounded-lg bg-[#f5f5f5] p-3 text-center">
        <view>
          <view class="text-lg font-bold text-[#1677ff]">{{ summary.availablePoints }}</view>
          <view class="text-xs text-[#8c8c8c]">可用点数</view>
        </view>
        <view>
          <view class="text-lg font-bold text-[#fa8c16]">{{ summary.frozenPoints }}</view>
          <view class="text-xs text-[#8c8c8c]">冻结点数</view>
        </view>
        <view>
          <view class="text-lg font-bold text-[#52c41a]">{{ summary.totalConsumed }}</view>
          <view class="text-xs text-[#8c8c8c]">累计实扣</view>
        </view>
      </view>
      <template #footer>
        <wd-button size="small" plain @click="goAccountProfile">账号设置与退出</wd-button>
      </template>
    </wd-card>

    <wd-cell-group border>
      <wd-cell
        title="官方平台账号绑定"
        :value="accounts.length > 0 ? `已授权 ${accounts.length} 个` : '官方接口申请中'"
        is-link
        clickable
        @click="togglePanel('platforms')"
      />
      <view v-if="activePanel === 'platforms'" class="bg-[#fafafa] px-4 py-2.5 text-xs text-[#595959] space-y-1">
        <view v-for="acc in accounts" :key="acc.id">{{ acc.platform }} · {{ acc.accountName }}（{{ acc.status }}）</view>
        <view v-if="accounts.length === 0">暂未绑定官方 OAuth 账号，发布时自动走分享/导出降级。</view>
      </view>

      <wd-cell
        title="团队成员与月度上限"
        :value="`${members.length} 人`"
        is-link
        clickable
        @click="togglePanel('team')"
      />
      <view v-if="activePanel === 'team'" class="bg-[#fafafa] px-4 py-2.5 text-xs text-[#595959] space-y-1">
        <view v-for="m in members" :key="m.id">成员 #{{ m.userId }} · {{ m.role }} · 月上限 {{ m.monthlyLimit ?? '不限' }}</view>
        <view v-if="members.length === 0">暂未配置子成员，可在 Web 端「团队成员」邀请。</view>
      </view>

      <wd-cell
        title="品牌套装"
        :value="brand.defaultEndText ? '已配置' : '未配置'"
        is-link
        clickable
        @click="togglePanel('brand')"
      />
      <view v-if="activePanel === 'brand'" class="bg-[#fafafa] px-4 py-2.5 text-xs text-[#595959] space-y-1">
        <view>片尾引导：{{ brand.defaultEndText || '未设置' }}</view>
        <view>免责声明：{{ brand.disclaimer || '无' }}</view>
      </view>

      <wd-cell title="模板成片（现场录音口播）" value="进入" is-link clickable @click="goTemplate" />
    </wd-cell-group>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '我的' } });
import { onShow } from '@dcloudio/uni-app';
import { computed, reactive, ref } from 'vue';
import {
  getAppBrandKit,
  getAppQuotaSummary,
  listAppPlatformAccounts,
  listAppTeamMembers,
  type AppQuotaSummary
} from '@/api/mkt';
import { useUserStore } from '@/store';

const userStore = useUserStore();
const appTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const accountCardTitle = computed(() => {
  const displayName = userStore.userInfo.nickName || userStore.userInfo.userName;
  return displayName ? `${displayName} · ${appTitle}` : `${appTitle} 商家账号`;
});

const activePanel = ref<'platforms' | 'team' | 'brand' | ''>('');
const accounts = ref<Array<{ id: number; platform: string; accountName: string; status: string }>>([]);
const members = ref<Array<{ id: number; userId: number; role: string; monthlyLimit?: number }>>([]);
const brand = reactive<{ logoUrl?: string; defaultEndText?: string; disclaimer?: string }>({});
const summary = reactive<AppQuotaSummary>({
  availablePoints: 0,
  frozenPoints: 0,
  totalRecharged: 0,
  totalConsumed: 0
});

const togglePanel = (key: 'platforms' | 'team' | 'brand') => {
  activePanel.value = activePanel.value === key ? '' : key;
};

const goAccountProfile = () => {
  uni.navigateTo({ url: '/pages/mine/index' });
};

const goTemplate = () => {
  uni.navigateTo({ url: '/pages/mkt/template/index' });
};

onShow(async () => {
  try {
    const [q, accs, mems, bk] = await Promise.all([
      getAppQuotaSummary().catch(() => null),
      listAppPlatformAccounts().catch(() => []),
      listAppTeamMembers().catch(() => []),
      getAppBrandKit().catch(() => null)
    ]);
    if (q) Object.assign(summary, q);
    accounts.value = accs ?? [];
    members.value = mems ?? [];
    if (bk) Object.assign(brand, bk);
  } catch {
    // 忽略未登录状态
  }
});
</script>

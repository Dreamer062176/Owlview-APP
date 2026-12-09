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
        <view class="flex justify-between gap-2">
          <wd-button size="small" type="primary" @click="togglePanel('recharge')">套餐充值</wd-button>
          <wd-button size="small" plain @click="goAccountProfile">账号设置与退出</wd-button>
        </view>
      </template>
    </wd-card>

    <wd-cell-group border>
      <!-- 套餐充值与我的订单 -->
      <wd-cell
        title="套餐充值与订单"
        :value="`${payProducts.length} 款套餐`"
        is-link
        clickable
        @click="togglePanel('recharge')"
      />
      <view v-if="activePanel === 'recharge'" class="bg-[#fafafa] px-4 py-3 space-y-2.5 text-xs">
        <view
          v-for="pkg in payProducts"
          :key="pkg.id"
          class="flex items-center justify-between rounded-xl border border-[#f0f0f0] bg-white p-3"
        >
          <view>
            <view class="text-sm font-semibold text-[#141414]">{{ pkg.name }}</view>
            <view class="mt-0.5 text-[#8c8c8c]">
              到账 {{ pkg.points }} 点{{ pkg.bonusPoints > 0 ? ` + 赠 ${pkg.bonusPoints} 点` : '' }}
            </view>
          </view>
          <view class="flex items-center gap-2">
            <text class="text-base font-bold text-[#fa541c]">¥{{ (pkg.priceFen / 100).toFixed(2) }}</text>
            <wd-button
              size="small"
              type="primary"
              :loading="orderingId === pkg.id"
              @click="handleOrder(pkg.id)"
            >
              下单
            </wd-button>
          </view>
        </view>
        <view v-if="payProducts.length === 0" class="py-2 text-center text-[#8c8c8c]">暂无上架充值套餐</view>

        <view v-if="orders.length > 0" class="border-t border-[#f0f0f0] pt-2 space-y-1.5">
          <view class="font-medium text-[#595959]">最近充值订单（{{ orders.length }}）</view>
          <view
            v-for="ord in orders.slice(0, 5)"
            :key="ord.id"
            class="flex items-center justify-between rounded bg-white px-2.5 py-1.5 text-[11px]"
          >
            <text class="truncate">{{ ord.orderNo }}</text>
            <text class="shrink-0 text-[#1677ff]">
              ¥{{ ((ord.amountFen || 0) / 100).toFixed(2) }} · {{ ord.status === 'paid' ? '已支付' : ord.status }}
            </text>
          </view>
        </view>
      </view>

      <!-- 官方平台账号绑定 -->
      <wd-cell
        title="官方平台账号绑定"
        :value="accounts.length > 0 ? `已授权 ${accounts.length} 个` : '官方接口申请中'"
        is-link
        clickable
        @click="togglePanel('platforms')"
      />
      <view v-if="activePanel === 'platforms'" class="bg-[#fafafa] px-4 py-2.5 text-xs text-[#595959] space-y-1">
        <view v-for="acc in accounts" :key="acc.id">{{ acc.platform }} · {{ acc.accountName }}（{{ acc.status }}）</view>
        <view v-if="accounts.length === 0">暂未绑定官方 OAuth 账号，发布时自动走存相册/分享降级。</view>
      </view>

      <!-- 团队成员与邀请码 -->
      <wd-cell
        title="团队成员与邀请码"
        :value="`${members.length} 人`"
        is-link
        clickable
        @click="togglePanel('team')"
      />
      <view v-if="activePanel === 'team'" class="bg-[#fafafa] px-4 py-3 text-xs text-[#595959] space-y-2.5">
        <view class="flex items-center gap-2">
          <view class="flex-1">
            <wd-input v-model="joinCode" clearable placeholder="输入邀请码加入他人团队" />
          </view>
          <wd-button size="small" type="primary" :loading="joiningTeam" @click="handleJoinTeam">入团</wd-button>
        </view>
        <view class="flex gap-2">
          <wd-button size="small" type="primary" plain @click="handleCreateInvite('mkt_member')">生成成员邀请码</wd-button>
          <wd-button size="small" plain @click="handleCreateInvite('mkt_viewer')">生成只读访客码</wd-button>
        </view>
        <view v-if="latestInviteCode" class="rounded-lg bg-[#f6ffed] px-3 py-2 text-[#389e0d]">
          最新邀请码：{{ latestInviteCode }}（已自动复制，7 天有效）
        </view>
        <view
          v-for="m in members"
          :key="m.id"
          class="flex items-center justify-between rounded-lg bg-white px-3 py-2"
        >
          <view>
            <text class="font-medium text-[#141414]">成员 #{{ m.userId }}</text>
            <text class="ml-1.5 text-[#8c8c8c]">{{ m.role }}</text>
          </view>
          <view class="flex items-center gap-2">
            <text class="text-[#595959]">月上限：{{ m.monthlyLimit ?? '不限' }}</text>
            <text class="text-[#1677ff]" @click="openLimitPopup(m)">改限额</text>
          </view>
        </view>
        <view v-if="members.length === 0">暂未配置子成员，点击上方按钮生成邀请码。</view>
      </view>

      <!-- 品牌套装 -->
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

      <wd-cell title="作品库（视频/图片/文案）" value="进入" is-link clickable @click="goPage('/pages/mkt/asset/index')" />
      <wd-cell title="数据看板（播放/挂车/成交）" value="进入" is-link clickable @click="goPage('/pages/mkt/dashboard/index')" />
      <wd-cell title="模板成片（现场录音口播）" value="进入" is-link clickable @click="goTemplate" />
    </wd-cell-group>

    <!-- 成员月度额度上限编辑弹层 -->
    <wd-popup v-model="limitPopupVisible" position="bottom" round custom-style="padding: 16px;">
      <view class="space-y-3 pb-4">
        <view class="text-base font-semibold">设置成员 #{{ editingMemberUserId }} 月度额度上限</view>
        <wd-input v-model="editingLimit" type="number" placeholder="留空表示不限制" />
        <view class="grid grid-cols-2 gap-2">
          <wd-button plain block @click="limitPopupVisible = false">取消</wd-button>
          <wd-button type="primary" block @click="handleSaveLimit">保存上限</wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script setup lang="ts">
definePage({ style: { navigationBarTitleText: '我的' } });
import { onShow } from '@dcloudio/uni-app';
import { computed, reactive, ref } from 'vue';
import {
  createAppPayOrder,
  createAppTeamInvite,
  getAppBrandKit,
  getAppQuotaSummary,
  joinAppTeamByCode,
  listAppPayProducts,
  listAppPlatformAccounts,
  listAppTeamMembers,
  pageAppMyPayOrders,
  updateAppTeamMemberLimit,
  type AppPayOrder,
  type AppPayProduct,
  type AppQuotaSummary
} from '@/api/mkt';
import { useUserStore } from '@/store';

const userStore = useUserStore();
const appTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const accountCardTitle = computed(() => {
  const displayName = userStore.userInfo.nickName || userStore.userInfo.userName;
  return displayName ? `${displayName} · ${appTitle}` : `${appTitle} 商家账号`;
});

const activePanel = ref<'recharge' | 'platforms' | 'team' | 'brand' | ''>('recharge');
const accounts = ref<Array<{ id: number; platform: string; accountName: string; status: string }>>([]);
const members = ref<Array<{ id: number; userId: number; role: string; monthlyLimit?: number }>>([]);
const payProducts = ref<AppPayProduct[]>([]);
const orders = ref<AppPayOrder[]>([]);
const orderingId = ref<number | null>(null);
const latestInviteCode = ref('');
const joinCode = ref('');
const joiningTeam = ref(false);
const limitPopupVisible = ref(false);
const editingMemberId = ref<number | null>(null);
const editingMemberUserId = ref<number>(0);
const editingLimit = ref('');
const brand = reactive<{ logoUrl?: string; defaultEndText?: string; disclaimer?: string }>({});
const summary = reactive<AppQuotaSummary>({
  availablePoints: 0,
  frozenPoints: 0,
  totalRecharged: 0,
  totalConsumed: 0
});

const togglePanel = (key: 'recharge' | 'platforms' | 'team' | 'brand') => {
  activePanel.value = activePanel.value === key ? '' : key;
};

const goAccountProfile = () => {
  uni.navigateTo({ url: '/pages/mine/index' });
};

const goTemplate = () => {
  uni.navigateTo({ url: '/pages/mkt/template/index' });
};

const goPage = (url: string) => {
  uni.navigateTo({ url });
};

const loadAll = async () => {
  try {
    const [q, accs, mems, bk, prods, ordPage] = await Promise.all([
      getAppQuotaSummary().catch(() => null),
      listAppPlatformAccounts().catch(() => []),
      listAppTeamMembers().catch(() => []),
      getAppBrandKit().catch(() => null),
      listAppPayProducts().catch(() => []),
      pageAppMyPayOrders(1, 20).catch(() => null)
    ]);
    if (q) Object.assign(summary, q);
    accounts.value = accs ?? [];
    members.value = mems ?? [];
    payProducts.value = prods ?? [];
    orders.value = ordPage?.rows ?? [];
    if (bk) Object.assign(brand, bk);
  } catch {
    // 忽略未登录状态
  }
};

const handleOrder = async (payProductId: number) => {
  orderingId.value = payProductId;
  try {
    const ord = await createAppPayOrder(payProductId, 'wechat');
    uni.showToast({ title: `订单 ${ord.orderNo} 已创建`, icon: 'success' });
    await loadAll();
  } finally {
    orderingId.value = null;
  }
};

const handleCreateInvite = async (role: string) => {
  const res = await createAppTeamInvite(role, 10);
  latestInviteCode.value = res.code;
  uni.setClipboardData({
    data: res.code,
    success: () => uni.showToast({ title: '邀请码已复制', icon: 'success' })
  });
};

const handleJoinTeam = async () => {
  if (!joinCode.value.trim()) {
    uni.showToast({ title: '请输入团队邀请码', icon: 'none' });
    return;
  }
  joiningTeam.value = true;
  try {
    await joinAppTeamByCode(joinCode.value.trim());
    joinCode.value = '';
    uni.showToast({ title: '已成功加入团队', icon: 'success' });
    await loadAll();
  } finally {
    joiningTeam.value = false;
  }
};

const openLimitPopup = (m: { id: number; userId: number; monthlyLimit?: number }) => {
  editingMemberId.value = m.id;
  editingMemberUserId.value = m.userId;
  editingLimit.value = m.monthlyLimit ? String(m.monthlyLimit) : '';
  limitPopupVisible.value = true;
};

const handleSaveLimit = async () => {
  if (!editingMemberId.value) return;
  const val = editingLimit.value.trim() ? Number(editingLimit.value) : null;
  await updateAppTeamMemberLimit(editingMemberId.value, val);
  uni.showToast({ title: '月度上限已更新', icon: 'success' });
  limitPopupVisible.value = false;
  await loadAll();
};

onShow(() => {
  void loadAll();
});
</script>

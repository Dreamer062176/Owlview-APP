<script lang="ts" setup>
import { useTokenStore, useUserStore } from '@/store';
import { clearAppBadges } from '@/utils/app-badges';
import { closePush } from '@/utils/push';

definePage({ style: { navigationBarTitleText: '我的' } });

const tokenStore = useTokenStore();
const userStore = useUserStore();
const appTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const avatarUrl = computed(() => String(userStore.userInfo.avatarUrl || '/static/images/default-avatar.png'));

function go(url: string) {
  uni.navigateTo({ url });
}

async function logout() {
  closePush();
  await tokenStore.logout();
  clearAppBadges();
  uni.reLaunch({ url: '/pages/login/login' });
}
</script>

<template>
  <view class="page">
    <view class="profile-card">
      <image class="avatar" :src="avatarUrl" />
      <view>
        <view class="name">{{ userStore.userInfo.nickName || userStore.userInfo.userName || '未登录' }}</view>
        <view class="account">{{ userStore.userInfo.userName || '-' }}</view>
      </view>
    </view>

    <view class="menu-card">
      <view class="menu-item" @tap="go('/pages/mine/profile')">
        <text>个人资料</text>
        <text>›</text>
      </view>
      <view class="menu-item" @tap="go('/pages/mine/password')">
        <text>修改密码</text>
        <text>›</text>
      </view>
      <view class="menu-item">
        <text>关于应用</text>
        <text>{{ appTitle }}</text>
      </view>
    </view>

    <button class="logout" @tap="logout">退出登录</button>
  </view>
</template>

<style lang="scss" scoped>
.profile-card {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 36rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, #1769e0, #26a69a);
  color: #fff;
}
.avatar {
  width: 104rpx;
  height: 104rpx;
  border: 4rpx solid rgba(255, 255, 255, 0.55);
  border-radius: 50%;
}
.name {
  font-size: 34rpx;
  font-weight: 800;
}
.account {
  margin-top: 8rpx;
  color: rgba(255, 255, 255, 0.8);
  font-size: 24rpx;
}
.menu-card {
  margin-top: 24rpx;
  overflow: hidden;
  border-radius: 24rpx;
  background: #fff;
}
.menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 32rpx;
  border-bottom: 1rpx solid #eef1f6;
  color: #17233d;
  font-size: 28rpx;
}
.menu-item text:last-child {
  color: #98a2b3;
}
.logout {
  margin-top: 34rpx;
  border-radius: 999rpx;
  background: #fff;
  color: #e5484d;
  font-size: 30rpx;
}
</style>

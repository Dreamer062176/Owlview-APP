<script lang="ts" setup>
import { getCodeImg } from '@/api/auth';
import { useTokenStore } from '@/store';
import { syncAppBadges } from '@/utils/app-badges';
import { initPush } from '@/utils/push';
import { toast } from '@/utils/ui';

definePage({
  style: {
    navigationStyle: 'custom',
    navigationBarTitleText: '登录'
  }
});

const tokenStore = useTokenStore();
const appTitle = import.meta.env.VITE_APP_TITLE || 'Owlview 营销';
const appLogoMark = import.meta.env.VITE_APP_LOGO_MARK || appTitle.slice(0, 2).toUpperCase();
const appSubtitle = import.meta.env.VITE_APP_SUBTITLE || 'AI 电商短视频创作与发布平台';
const loading = ref(false);
const captcha = ref({ captchaEnabled: true, uuid: '', img: '' });
const form = reactive({ username: '', password: '', code: '' });

async function loadCaptcha() {
  try {
    const data = await getCodeImg();
    captcha.value = {
      captchaEnabled: data.captchaEnabled,
      uuid: data.uuid || '',
      img: data.img || ''
    };
  } catch {
    captcha.value.captchaEnabled = false;
  }
}

async function submitLogin() {
  if (!form.username || !form.password) {
    toast('请输入账号和密码');
    return;
  }
  if (captcha.value.captchaEnabled && !form.code) {
    toast('请输入验证码');
    return;
  }

  loading.value = true;
  try {
    await tokenStore.login({
      username: form.username,
      password: form.password,
      code: form.code,
      uuid: captcha.value.uuid
    });
    await syncAppBadges({ force: true });
    initPush();
    uni.reLaunch({ url: '/pages/mkt/home/index' });
  } catch {
    if (captcha.value.captchaEnabled) {
      form.code = '';
      await loadCaptcha();
    }
  } finally {
    loading.value = false;
  }
}

onLoad(loadCaptcha);
</script>

<template>
  <view class="login-page">
    <view class="brand-block">
      <view class="brand-mark">{{ appLogoMark }}</view>
      <view class="brand-title">{{ appTitle }}</view>
      <view class="brand-subtitle">{{ appSubtitle }}</view>
    </view>

    <view class="login-panel">
      <view class="field">
        <text class="label">账号</text>
        <input v-model="form.username" class="input" placeholder="请输入账号" />
      </view>
      <view class="field">
        <text class="label">密码</text>
        <input v-model="form.password" class="input" password placeholder="请输入密码" />
      </view>
      <view v-if="captcha.captchaEnabled" class="field captcha-row">
        <view class="captcha-input">
          <text class="label">验证码</text>
          <input v-model="form.code" class="input" placeholder="请输入验证码" />
        </view>
        <image
          v-if="captcha.img"
          class="captcha-img"
          :src="`data:image/gif;base64,${captcha.img}`"
          @tap="loadCaptcha"
        />
      </view>
      <button class="login-button" :loading="loading" @tap="submitLogin">登录</button>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  padding: 96rpx 40rpx 40rpx;
  background: linear-gradient(180deg, #eaf2ff 0%, #f7f8fb 42%, #f7f8fb 100%);
}
.brand-block {
  margin-bottom: 56rpx;
}
.brand-mark {
  display: grid;
  width: 88rpx;
  height: 88rpx;
  place-items: center;
  border-radius: 24rpx;
  background: #1769e0;
  color: #fff;
  font-size: 48rpx;
  font-weight: 700;
}
.brand-title {
  margin-top: 24rpx;
  color: #17233d;
  font-size: 48rpx;
  font-weight: 700;
}
.brand-subtitle {
  margin-top: 12rpx;
  color: #6b7280;
  font-size: 28rpx;
}
.login-panel {
  padding: 36rpx;
  border: 1rpx solid #eef1f6;
  border-radius: 28rpx;
  background: #fff;
  box-shadow: 0 20rpx 50rpx rgba(23, 35, 61, 0.08);
}
.field {
  margin-bottom: 28rpx;
}
.label {
  display: block;
  margin-bottom: 12rpx;
  color: #344054;
  font-size: 26rpx;
  font-weight: 600;
}
.input {
  height: 88rpx;
  box-sizing: border-box;
  padding: 0 24rpx;
  border-radius: 18rpx;
  background: #f4f6fa;
  color: #17233d;
  font-size: 30rpx;
}
.captcha-row {
  display: flex;
  align-items: flex-end;
  gap: 18rpx;
}
.captcha-input {
  flex: 1;
}
.captcha-img {
  width: 220rpx;
  height: 88rpx;
  border-radius: 18rpx;
  background: #f4f6fa;
}
.login-button {
  height: 92rpx;
  margin-top: 16rpx;
  border-radius: 999rpx;
  background: #1769e0;
  color: #fff;
  font-size: 32rpx;
  font-weight: 700;
}
</style>

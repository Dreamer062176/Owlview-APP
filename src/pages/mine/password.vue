<script lang="ts" setup>
import { requestData } from '@/utils/request-data';
import { navigateBackLater, successToast, toast } from '@/utils/ui';

definePage({ style: { navigationBarTitleText: '修改密码' } });

const saving = ref(false);
const form = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' });

function updateUserPwdLocal(oldPassword: string, newPassword: string) {
  return requestData<void>({
    url: '/system/user/profile/updatePwd',
    method: 'PUT',
    data: { oldPassword, newPassword },
    header: { isEncrypt: true, repeatSubmit: false }
  });
}

async function save() {
  if (!form.oldPassword || !form.newPassword) {
    toast('请输入旧密码和新密码');
    return;
  }
  if (form.newPassword !== form.confirmPassword) {
    toast('两次输入的新密码不一致');
    return;
  }
  saving.value = true;
  try {
    await updateUserPwdLocal(form.oldPassword, form.newPassword);
    successToast('修改成功');
    navigateBackLater();
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <view class="page">
    <view class="form-card">
      <view class="field">
        <text class="label">旧密码</text>
        <input v-model="form.oldPassword" class="input" password placeholder="请输入旧密码" />
      </view>
      <view class="field">
        <text class="label">新密码</text>
        <input v-model="form.newPassword" class="input" password placeholder="请输入新密码" />
      </view>
      <view class="field">
        <text class="label">确认新密码</text>
        <input v-model="form.confirmPassword" class="input" password placeholder="请再次输入新密码" />
      </view>
    </view>
    <button class="submit" :loading="saving" @tap="save">保存密码</button>
  </view>
</template>

<style lang="scss" scoped>
.field {
  padding: 26rpx 30rpx;
  border-bottom: 1rpx solid #eef1f6;
}
.label {
  display: block;
  margin-bottom: 12rpx;
  color: #344054;
  font-size: 26rpx;
  font-weight: 700;
}
.input {
  height: 72rpx;
  color: #17233d;
  font-size: 30rpx;
}
.submit {
  height: 92rpx;
  margin-top: 34rpx;
  border-radius: 999rpx;
  background: #1769e0;
  color: #fff;
  font-size: 32rpx;
  font-weight: 700;
}
</style>

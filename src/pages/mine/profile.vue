<script lang="ts" setup>
import { useUserStore } from '@/store';
import { chooseImageFile, uploadOssFile } from '@/utils/oss-file';
import { requestData } from '@/utils/request-data';
import { chooseActionOption, navigateBackLater, successToast, toast } from '@/utils/ui';

definePage({ style: { navigationBarTitleText: '个人资料' } });

interface ProfileUser {
  nickName?: string;
  phoneNumber?: string;
  phonenumber?: string;
  email?: string;
  gender?: string;
  sex?: string;
  avatar?: string | number;
  avatarUrl?: string;
}

interface UserProfileResult {
  user?: ProfileUser;
}

interface UserProfileForm {
  nickName?: string;
  phoneNumber?: string;
  email?: string;
  gender?: string;
  avatar?: string | number;
}

const userStore = useUserStore();
const loading = ref(false);
const saving = ref(false);
const uploading = ref(false);
const avatarUrl = computed(() => String(userStore.userInfo.avatarUrl || '/static/images/default-avatar.png'));
const form = reactive({
  nickName: '',
  phoneNumber: '',
  email: '',
  gender: '0',
  avatar: undefined as string | number | undefined
});

const genderOptions = [
  { value: '0', label: '男' },
  { value: '1', label: '女' },
  { value: '2', label: '未知' }
];

function validateProfile() {
  if (!form.nickName.trim()) {
    toast('请输入昵称');
    return false;
  }
  if (form.nickName.length > 30) {
    toast('昵称不能超过30个字符');
    return false;
  }
  if (form.phoneNumber && !/^1[3-9]\d{9}$/.test(form.phoneNumber)) {
    toast('请输入正确的手机号码');
    return false;
  }
  if (form.email && (form.email.length > 50 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))) {
    toast('请输入正确的邮箱地址');
    return false;
  }
  return true;
}

function genderName(value?: string) {
  return genderOptions.find(item => item.value === value)?.label || '请选择';
}

async function changeGender() {
  const option = await chooseActionOption(genderOptions);
  if (option) {
    form.gender = option.value;
  }
}

async function chooseAvatar() {
  if (uploading.value || !validateProfile()) {
    return;
  }
  const filePath = await chooseImageFile();
  if (filePath) {
    await uploadAvatar(filePath);
  }
}

function getUserProfileLocal() {
  return requestData<UserProfileResult>({ url: '/system/user/profile', method: 'GET' });
}

function updateUserProfileLocal(data: UserProfileForm) {
  return requestData<void>({ url: '/system/user/profile', method: 'PUT', data });
}

async function uploadAvatar(filePath: string) {
  uploading.value = true;
  try {
    const oss = await uploadOssFile(filePath, 'avatar');
    await updateUserProfileLocal({
      nickName: form.nickName,
      phoneNumber: form.phoneNumber,
      email: form.email,
      gender: form.gender,
      avatar: oss.ossId
    });
    form.avatar = oss.ossId;
    userStore.setUserAvatar(oss.url);
    await userStore.fetchUserInfo();
    successToast('头像已更新');
  } finally {
    uploading.value = false;
  }
}

async function loadProfile() {
  loading.value = true;
  try {
    const data = await getUserProfileLocal();
    Object.assign(form, {
      nickName: data.user?.nickName || '',
      phoneNumber: data.user?.phoneNumber || data.user?.phonenumber || '',
      email: data.user?.email || '',
      gender: data.user?.gender || data.user?.sex || '0',
      avatar: data.user?.avatar
    });
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (!validateProfile()) {
    return;
  }
  saving.value = true;
  try {
    await updateUserProfileLocal({
      nickName: form.nickName,
      phoneNumber: form.phoneNumber,
      email: form.email,
      gender: form.gender,
      avatar: form.avatar
    });
    await userStore.fetchUserInfo();
    successToast('保存成功');
    navigateBackLater();
  } finally {
    saving.value = false;
  }
}

onLoad(loadProfile);
</script>

<template>
  <view class="page">
    <view class="avatar-card">
      <image class="avatar" :src="avatarUrl" mode="aspectFill" />
      <view class="avatar-main">
        <view class="avatar-title">头像</view>
        <view class="avatar-desc">选择相册或拍照上传</view>
      </view>
      <button class="avatar-btn" :loading="uploading" @tap="chooseAvatar">更换</button>
    </view>

    <view class="form-card">
      <view class="field">
        <text class="label">昵称</text>
        <input v-model="form.nickName" class="input" placeholder="请输入昵称" />
      </view>
      <view class="field">
        <text class="label">手机号</text>
        <input v-model="form.phoneNumber" class="input" type="number" placeholder="请输入手机号" />
      </view>
      <view class="field">
        <text class="label">邮箱</text>
        <input v-model="form.email" class="input" placeholder="请输入邮箱" />
      </view>
      <view class="field row-field" @tap="changeGender">
        <text class="label inline">性别</text>
        <view class="value">{{ genderName(form.gender) }}</view>
      </view>
    </view>
    <button class="submit" :loading="saving" @tap="save">保存资料</button>
  </view>
</template>

<style lang="scss" scoped>
.avatar-card {
  display: flex;
  align-items: center;
  gap: 22rpx;
  margin-bottom: 24rpx;
  padding: 30rpx;
  border-radius: 24rpx;
  background: #fff;
}
.avatar {
  width: 104rpx;
  height: 104rpx;
  border-radius: 50%;
  background: #eef1f6;
}
.avatar-main {
  flex: 1;
  min-width: 0;
}
.avatar-title {
  color: #17233d;
  font-size: 30rpx;
  font-weight: 800;
}
.avatar-desc {
  margin-top: 8rpx;
  color: #8a93a5;
  font-size: 24rpx;
}
.avatar-btn {
  width: 132rpx;
  height: 64rpx;
  margin: 0;
  border-radius: 999rpx;
  background: #eef6ff;
  color: #1769e0;
  font-size: 24rpx;
  line-height: 64rpx;
}
.field {
  padding: 26rpx 30rpx;
  border-bottom: 1rpx solid #eef1f6;
}
.row-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 76rpx;
}
.label {
  display: block;
  margin-bottom: 12rpx;
  color: #344054;
  font-size: 26rpx;
  font-weight: 700;
}
.label.inline {
  margin-bottom: 0;
}
.input {
  height: 72rpx;
  color: #17233d;
  font-size: 30rpx;
}
.value {
  color: #17233d;
  font-size: 28rpx;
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

<script lang="ts" setup>
import { hasPermi } from '@/utils/permission';
import { toast } from '@/utils/ui';
import { getWorkflowFormConfigs, type WorkflowFormConfig } from '@/utils/workflow-form';

definePage({ style: { navigationBarTitleText: '工作台' } });

const applications = computed(() =>
  getWorkflowFormConfigs().filter(item => {
    const permission = item.permissions?.list || item.permissions?.add;
    return !permission || hasPermi(permission);
  })
);

function openApplication(item: WorkflowFormConfig) {
  if (item.status === 'todo' || !item.appPath) {
    toast('该业务暂未接入移动端');
    return;
  }
  const permission = item.permissions?.list;
  if (permission && !hasPermi(permission)) {
    toast('暂无查看权限');
    return;
  }
  uni.navigateTo({ url: item.listPath || item.appPath });
}
</script>

<template>
  <view class="page">
    <view class="head-card">
      <view class="title">工作台</view>
      <view class="desc">选择业务应用，进入对应申请与审批记录</view>
    </view>

    <app-section-title title="业务应用" />
    <view class="icon-safelist">
      <view class="i-carbon-calendar" />
      <view class="i-carbon-shopping-cart" />
      <view class="i-carbon-time" />
      <view class="i-carbon-plane" />
      <view class="i-carbon-application" />
    </view>
    <view class="app-grid">
      <view
        v-for="item in applications"
        :key="item.pcPath"
        class="app-card"
        :class="{ disabled: item.status === 'todo' || !item.appPath }"
        @tap="openApplication(item)"
      >
        <view class="app-top">
          <view
            class="app-icon"
            :style="{ background: `${item.color || '#1769e0'}1a`, color: item.color || '#1769e0' }"
          >
            <view :class="[item.icon || 'i-carbon-application', 'text-22px']" />
          </view>
          <text v-if="item.status === 'todo' || !item.appPath" class="todo-tag">待接入</text>
        </view>
        <view class="app-title">{{ item.title }}</view>
        <view class="app-desc">{{ item.description || '业务审批申请' }}</view>
      </view>
    </view>

    <view v-if="!applications.length" class="apply-empty">
      <app-empty text="暂无可访问的业务应用" />
    </view>
  </view>
</template>

<style lang="scss" scoped>
.head-card {
  padding: 34rpx;
  border-radius: 28rpx;
  background: linear-gradient(135deg, #1769e0, #26a69a);
  color: #fff;
}
.title {
  overflow: hidden;
  font-size: 40rpx;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.desc {
  margin-top: 10rpx;
  color: rgba(255, 255, 255, 0.82);
  font-size: 24rpx;
  line-height: 1.45;
}
.app-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
}
.icon-safelist {
  display: none;
}
.app-card {
  min-width: 0;
  min-height: 210rpx;
  box-sizing: border-box;
  padding: 24rpx;
  border-radius: 24rpx;
  background: #fff;
  box-shadow: 0 10rpx 28rpx rgba(23, 35, 61, 0.05);
}
.app-card.disabled {
  opacity: 0.72;
}
.app-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}
.app-icon {
  display: grid;
  flex-shrink: 0;
  width: 68rpx;
  height: 68rpx;
  place-items: center;
  border-radius: 18rpx;
}
.todo-tag {
  flex-shrink: 0;
  padding: 6rpx 12rpx;
  border-radius: 999rpx;
  background: #f2f4f7;
  color: #98a2b3;
  font-size: 20rpx;
}
.app-title {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 20rpx;
  color: #17233d;
  font-size: 30rpx;
  font-weight: 800;
  line-height: 1.3;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}
.app-desc {
  display: -webkit-box;
  overflow: hidden;
  min-height: 64rpx;
  margin-top: 8rpx;
  color: #667085;
  font-size: 23rpx;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}
.apply-empty {
  padding-top: 70rpx;
}
</style>

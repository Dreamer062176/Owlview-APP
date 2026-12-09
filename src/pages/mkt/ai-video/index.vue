<route lang="jsonc">
{
  "style": {
    "navigationBarTitleText": "AI 成片"
  }
}
</route>

<template>
  <view class="p-4 space-y-3">
    <view v-for="item in projects" :key="item.id" class="rounded-xl bg-white p-4 shadow-sm" @click="openStudio(item.id)">
      <view class="font-medium text-sm">{{ item.title }}</view>
      <view class="mt-1 text-xs text-gray-400">{{ item.updateTime }}</view>
    </view>
    <view v-if="projects.length === 0" class="py-10 text-center text-xs text-gray-400">
      暂无 AI 成片项目，请从商品库带图创建
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { ref } from 'vue';
import { listAppAiProjects, type AppAiProject } from '@/api/mkt';

const projects = ref<AppAiProject[]>([]);

const loadProjects = async () => {
  try {
    const res = await listAppAiProjects(1, 20);
    projects.value = res?.rows ?? [];
  } catch {
    projects.value = [];
  }
};

const openStudio = (id: number) => {
  uni.navigateTo({ url: `/pages/mkt/ai-video/studio?id=${id}` });
};

onShow(() => {
  void loadProjects();
});
</script>

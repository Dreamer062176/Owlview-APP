<template>
  <slot />
  <global-push-notice />
  <global-message-bell v-if="!isMktPage" />
</template>

<script setup lang="ts">
import { computed } from 'vue';

const isMktPage = computed(() => {
  try {
    const pages = getCurrentPages();
    const current = pages[pages.length - 1];
    return Boolean(current?.route?.startsWith('pages/mkt/'));
  } catch {
    return false;
  }
});
</script>

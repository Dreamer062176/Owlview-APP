<script lang="ts" setup>
withDefaults(
  defineProps<{
    text?: string | number;
    tone?: 'primary' | 'muted' | 'danger' | 'warning';
  }>(),
  {
    text: '-',
    tone: 'primary'
  }
);
</script>

<template>
  <view class="status" :class="`tone-${tone}`">{{ text || '-' }}</view>
</template>

<style lang="scss" scoped>
.status.tone-muted {
  background: #f2f4f7;
  color: #98a2b3;
}

.status.tone-danger {
  background: #fff1f1;
  color: #e5484d;
}

.status.tone-warning {
  background: #fff7e6;
  color: #b45309;
}
</style>

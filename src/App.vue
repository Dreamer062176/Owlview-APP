<script setup lang="ts">
import { onHide, onShow } from '@dcloudio/uni-app';
import { getCurrentInstance, onMounted, onUnmounted } from 'vue';
import { navigateToInterceptor } from '@/router/interceptor';
import { permission } from '@/router/permission';
import { tabbarStore } from '@/tabbar/store';
import { syncAppBadges } from '@/utils/app-badges';
import { closePush, initPush } from '@/utils/push';

const { proxy } = (getCurrentInstance() || {}) as any;
const router = proxy?.$router;

router && permission.install(router);

onShow(() => {
  const options = typeof uni.getEnterOptionsSync === 'function' ? uni.getEnterOptionsSync() : undefined;
  // 处理直接进入页面路由的情况：如h5直接输入路由、微信小程序分享后进入等
  if (options?.path) {
    navigateToInterceptor.invoke({ url: `/${options.path}`, query: options.query });
  } else {
    navigateToInterceptor.invoke({ url: '/' });
  }
  syncAppBadges();
  initPush();
});
onHide(() => {
  closePush();
});

// #ifdef H5
function syncTabbarWhenPageVisible() {
  if (document.visibilityState === 'visible') {
    tabbarStore.syncCurIdxByCurrentPageAsync();
  }
}

onMounted(() => {
  document.addEventListener('visibilitychange', syncTabbarWhenPageVisible);
  window.addEventListener('pageshow', syncTabbarWhenPageVisible);
});

onUnmounted(() => {
  document.removeEventListener('visibilitychange', syncTabbarWhenPageVisible);
  window.removeEventListener('pageshow', syncTabbarWhenPageVisible);
});
// #endif
</script>

<style lang="scss">
@use './styles/mobile.scss';

:root,
page {
  --wot-color-theme: #1677ff;
  --wot-button-primary-bg-color: #1677ff;
  --wot-button-primary-color: #ffffff;
  --wot-card-radius: 12px;
  --wot-card-padding: 14px;
  background-color: #f5f5f5;
}
</style>

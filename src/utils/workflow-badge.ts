import { setTabbarBadgeByPath } from '@/tabbar/store';

export function syncTaskTabbarBadge(waitCount: number) {
  setTabbarBadgeByPath('/pages/task/index', waitCount || undefined);
}

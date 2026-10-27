import { tabbarStore } from '@/tabbar/store';

interface RouteLocationLike {
  path: string;
}

interface RouterLike {
  beforeEach: (
    guard: (to: RouteLocationLike, from: RouteLocationLike, next: () => void) => void
  ) => void;
}

export const permission = {
  install(router: RouterLike) {
    router.beforeEach((to, _from, next) => {
      const path = to.path;
      tabbarStore.setAutoCurIdx(path);
      next();
    });
  }
};

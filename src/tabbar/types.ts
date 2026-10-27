export type CustomTabBarItemBadge = number | 'dot';

export interface CustomTabBarItem {
  text: string;
  pagePath: string;
  iconType: 'unocss';
  icon: string;
  badge?: CustomTabBarItemBadge;
  isBulge?: boolean;
  roles?: string[];
  permissions?: string[];
}

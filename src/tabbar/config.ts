import type { TabBar } from '@uni-helper/vite-plugin-uni-pages';
import type { CustomTabBarItem } from './types';

/**
 * Owlview 营销 APP 商家端底栏（顺应「选品 → 成片 → 发布」主闭环，成片居 C 位；不含系统管理页）
 */
export const customTabbarList: CustomTabBarItem[] = [
  { text: '首页', pagePath: 'pages/mkt/home/index', iconType: 'unocss', icon: 'i-carbon-home' },
  { text: '商品', pagePath: 'pages/mkt/product/index', iconType: 'unocss', icon: 'i-carbon-shopping-bag' },
  { text: '成片', pagePath: 'pages/mkt/ai-video/index', iconType: 'unocss', icon: 'i-carbon-video' },
  { text: '发布', pagePath: 'pages/mkt/publish/index', iconType: 'unocss', icon: 'i-carbon-send' },
  { text: '我的', pagePath: 'pages/mkt/mine/index', iconType: 'unocss', icon: 'i-carbon-user' }
];

export const tabbarCacheEnable = true;
export const customTabbarEnable = true;
export const needHideNativeTabbar = true;
export const tabbarList = customTabbarList;

export const tabBar: TabBar = {
  custom: true,
  color: '#8a93a5',
  selectedColor: '#1769e0',
  backgroundColor: '#ffffff',
  borderStyle: 'white',
  height: '56px',
  fontSize: '10px',
  iconWidth: '24px',
  spacing: '3px',
  list: customTabbarList.map(item => ({ text: item.text, pagePath: item.pagePath })) as unknown as TabBar['list']
};

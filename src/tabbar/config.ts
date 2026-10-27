import type { TabBar } from '@uni-helper/vite-plugin-uni-pages';
import type { CustomTabBarItem } from './types';

export const customTabbarList: CustomTabBarItem[] = [
  { text: '首页', pagePath: 'pages/index/index', iconType: 'unocss', icon: 'i-carbon-home' },
  { text: '待办', pagePath: 'pages/task/index', iconType: 'unocss', icon: 'i-carbon-task' },
  {
    text: '工作台',
    pagePath: 'pages/apply/index',
    iconType: 'unocss',
    icon: 'i-carbon-grid',
    permissions: ['workflow:instance:currentList', 'workflow:leave:list', 'workflow:leave:add']
  },
  { text: '我的', pagePath: 'pages/mine/index', iconType: 'unocss', icon: 'i-carbon-user' }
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

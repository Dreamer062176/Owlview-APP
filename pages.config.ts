import { defineUniPages } from '@uni-helper/vite-plugin-uni-pages'
import { tabBar } from './src/tabbar/config'

export default defineUniPages({
  globalStyle: {
    navigationStyle: 'default',
    navigationBarTitleText: 'Plus App',
    navigationBarBackgroundColor: '#f7f8fb',
    navigationBarTextStyle: 'black',
    backgroundColor: '#f7f8fb',
  },
  easycom: {
    autoscan: true,
  },
  tabBar: tabBar as any,
})

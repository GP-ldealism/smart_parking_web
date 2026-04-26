<template>
  <a-menu
    v-model:selected-keys="selectedKeys"
    v-model:open-keys="openKeys"
    mode="inline"
    :theme="props.isCollapsed ? 'dark' : 'light'"
    :style="{ height: '100%', borderRight: 0 }"
    :items="menuItemsWithIcons"
    @click="handleMenuClick"
  />
</template>

<script setup lang="ts">
import { ref, computed, h } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '../stores/user'
import {
  DashboardOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  BulbOutlined,
  LineChartOutlined,
  GiftOutlined,
  NotificationOutlined,
  UserOutlined,
  SettingOutlined,
  TeamOutlined,
  BookOutlined,
  HistoryOutlined,
  SecurityScanOutlined,
  CarOutlined
} from '@ant-design/icons-vue'

const props = defineProps<{
  isCollapsed: boolean
}>()

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const selectedKeys = computed(() => [route.path])
const openKeys = ref<string[]>([])

const allMenuItems = [
  {
    key: '/dashboard',
    icon: 'DashboardOutlined',
    label: '仪表盘',
    path: '/dashboard'
  },
  {
    key: '/parking-lots',
    icon: 'EnvironmentOutlined',
    label: '停车场',
    path: '/parking-lots'
  },
  {
    key: '/orders',
    icon: 'FileTextOutlined',
    label: '我的订单',
    path: '/orders'
  },
  {
    key: '/my-vehicles',
    icon: 'CarOutlined',
    label: '我的车辆',
    path: '/my-vehicles'
  },
  {
    key: '/recommendations',
    icon: 'BulbOutlined',
    label: '智能推荐',
    path: '/recommendations'
  },
  {
    key: '/predictions',
    icon: 'LineChartOutlined',
    label: '预测分析',
    path: '/predictions'
  },
  {
    key: '/coupons',
    icon: 'GiftOutlined',
    label: '优惠券',
    path: '/coupons'
  },
  {
    key: '/notifications',
    icon: 'NotificationOutlined',
    label: '消息通知',
    path: '/notifications'
  },
  {
    key: 'sub1',
    icon: 'UserOutlined',
    label: '个人中心',
    children: [
      {
        key: '/user/profile',
        label: '个人资料',
        path: '/user/profile'
      },
      {
        key: '/user/plates',
        label: '我的车辆',
        path: '/user/plates'
      },
      {
        key: '/user/preferences',
        label: '偏好设置',
        path: '/user/preferences'
      }
    ]
  },
  {
    key: 'sub2',
    icon: 'SettingOutlined',
    label: '系统管理',
    children: [
      {
        key: '/admin/users',
        label: '用户管理',
        path: '/admin/users'
      },
      {
        key: '/admin/parking-lots',
        label: '停车场管理',
        path: '/admin/parking-lots'
      },
      {
        key: '/admin/plates',
        label: '车牌管理',
        path: '/admin/plates'
      },
      {
        key: '/admin/coupons',
        label: '优惠券管理',
        path: '/admin/coupons'
      },
      {
        key: '/admin/logs',
        label: '系统日志',
        path: '/admin/logs'
      },
      {
        key: '/admin/blacklist',
        label: '黑名单管理',
        path: '/admin/blacklist'
      }
    ]
  }
]

const menuItems = computed(() => {
  // 只有管理员(role === 1)才能看到系统管理菜单
  if (userStore.user?.role === 1) {
    return allMenuItems
  }
  // 普通用户过滤掉系统管理菜单
  return allMenuItems.filter(item => item.key !== 'sub2')
})

const menuItemsWithIcons = computed(() => {
  return menuItems.value.map(item => {
    const menuItem: any = {
      key: item.key,
      label: item.label,
      icon: h(iconComponents[item.icon as keyof typeof iconComponents])
    }
    
    if (item.children) {
      menuItem.children = item.children.map(child => ({
        key: child.key,
        label: child.label
      }))
    }
    
    return menuItem
  })
})

const iconComponents = {
  DashboardOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  BulbOutlined,
  LineChartOutlined,
  GiftOutlined,
  NotificationOutlined,
  UserOutlined,
  SettingOutlined,
  TeamOutlined,
  BookOutlined,
  HistoryOutlined,
  SecurityScanOutlined,
  CarOutlined
}

const handleMenuClick = ({ key }: { key: string }) => {
  // 检查是否有token
  if (!userStore.token) {
    router.push('/login')
    return
  }
  
  const item = findMenuItemByKey(menuItems.value, key)
  if (item && item.path) {
    router.push(item.path)
  }
}

const findMenuItemByKey = (items: any[] | undefined, key: string): any => {
  if (!items || !Array.isArray(items)) {
    return null
  }
  for (const item of items) {
    if (item.key === key) {
      return item
    }
    if (item.children) {
      const found = findMenuItemByKey(item.children, key)
      if (found) {
        return found
      }
    }
  }
  return null
}
</script>

<style scoped>
/* Ant Design Vue 自带样式，无需额外样式 */
</style>
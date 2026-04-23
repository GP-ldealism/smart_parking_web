<template>
  <a-menu
    v-model:selected-keys="selectedKeys"
    v-model:open-keys="openKeys"
    mode="inline"
    :theme="props.isCollapsed ? 'dark' : 'light'"
    :style="{ height: '100%', borderRight: 0 }"
    @click="handleMenuClick"
  >
    <template v-for="item in menuItems" :key="item.key">
      <a-menu-item v-if="!item.children" :key="item.key">
        <template #icon>
          <component :is="iconComponents[item.icon as keyof typeof iconComponents]" />
        </template>
        {{ item.label }}
      </a-menu-item>
      <a-sub-menu v-else :key="item.key">
        <template #icon>
          <component :is="iconComponents[item.icon as keyof typeof iconComponents]" />
        </template>
        <template #title>{{ item.label }}</template>
        <a-menu-item 
          v-for="child in item.children" 
          :key="child.key"
        >
          {{ child.label }}
        </a-menu-item>
      </a-sub-menu>
    </template>
  </a-menu>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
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
  CreditCardOutlined,
  UserOutlined,
  SettingOutlined,
  TeamOutlined,
  BookOutlined,
  HistoryOutlined,
  SecurityScanOutlined
} from '@ant-design/icons-vue'

const props = defineProps<{
  isCollapsed: boolean
}>()

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const selectedKeys = computed(() => [route.path])
const openKeys = ref<string[]>([])

const menuItems = [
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
    key: '/payments',
    icon: 'CreditCardOutlined',
    label: '支付管理',
    path: '/payments'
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
        label: '车牌管理',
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
        key: '/admin/dict',
        label: '数据字典',
        path: '/admin/dict'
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

const iconComponents = {
  DashboardOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  BulbOutlined,
  LineChartOutlined,
  GiftOutlined,
  NotificationOutlined,
  CreditCardOutlined,
  UserOutlined,
  SettingOutlined,
  TeamOutlined,
  BookOutlined,
  HistoryOutlined,
  SecurityScanOutlined
}

const handleMenuClick = ({ key }: { key: string }) => {
  // 检查是否有token
  if (!userStore.token) {
    router.push('/login')
    return
  }
  
  const item = findMenuItemByKey(menuItems, key)
  if (item && item.path) {
    router.push(item.path)
  }
}

const findMenuItemByKey = (items: any[], key: string): any => {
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
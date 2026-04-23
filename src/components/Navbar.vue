<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'
import { MenuFoldOutlined, MenuUnfoldOutlined, BellOutlined, UserOutlined, SettingOutlined, DownOutlined } from '@ant-design/icons-vue'

const props = defineProps<{
  isCollapsed: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-sidebar'): void
}>()

const router = useRouter();
const userStore = useUserStore();

const toggleSidebar = () => {
  emit('toggle-sidebar')
}

const logout = () => {
  userStore.logout();
  router.push('/login');
}
</script>

<template>
  <div class="navbar">
    <!-- 左侧：菜单按钮和标题 -->
    <div class="navbar-left">
      <a-button
        type="text"
        @click="toggleSidebar"
        class="sidebar-toggle"
      >
        <template #icon>
          <MenuUnfoldOutlined v-if="props.isCollapsed" />
          <MenuFoldOutlined v-else />
        </template>
      </a-button>
      <h1 class="navbar-title">智慧云停车平台</h1>
    </div>
    
    <!-- 右侧：通知和用户菜单 -->
    <div class="navbar-right">
      <!-- 通知图标 -->
      <a-badge>
        <a-button type="text">
          <template #icon>
            <BellOutlined />
          </template>
        </a-button>
      </a-badge>
      
      <!-- 用户下拉菜单 -->
      <a-dropdown>
        <template #overlay>
          <a-menu>
            <a-menu-item key="1" @click="() => router.push('/user/profile')">
              <template #icon>
                <UserOutlined />
              </template>
              个人资料
            </a-menu-item>
            <a-menu-item key="2" @click="() => router.push('/user/preferences')">
              <template #icon>
                <SettingOutlined />
              </template>
              偏好设置
            </a-menu-item>
            <a-menu-divider />
            <a-menu-item key="3" @click="logout" danger>
              退出登录
            </a-menu-item>
          </a-menu>
        </template>
        <a-button type="text">
          {{ userStore.user?.nickname || '用户001' }}
          <template #icon>
            <DownOutlined />
          </template>
        </a-button>
      </a-dropdown>
    </div>
  </div>
</template>

<style scoped>
.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  height: 64px;
}

.navbar-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.navbar-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0;
}

.navbar-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.sidebar-toggle {
  color: #333;
}

:deep(.ant-btn-text) {
  color: #333;
}

:deep(.ant-dropdown-trigger) {
  color: #333;
}
</style>
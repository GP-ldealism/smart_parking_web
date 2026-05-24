<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'
import { MenuFoldOutlined, MenuUnfoldOutlined, BellOutlined, UserOutlined, SettingOutlined, DownOutlined } from '@ant-design/icons-vue'
import * as notificationApi from '../api/notification'

const props = defineProps<{
  isCollapsed: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle-sidebar'): void
}>()

const router = useRouter();
const userStore = useUserStore();
const unreadCount = ref(0);
let refreshTimer: number | null = null;

const toggleSidebar = () => {
  emit('toggle-sidebar')
}

const logout = async () => {
  await userStore.logout();
  router.push('/login');
}

const fetchUnreadCount = async () => {
  if (!userStore.user) return;
  
  try {
    const response = await notificationApi.getUnreadCount(userStore.user.id);
    if (response.code === 20000) {
      unreadCount.value = response.data;
    }
  } catch (error) {
    console.error('获取未读通知数量失败:', error);
  }
}

const handleNotificationClick = async () => {
  if (!userStore.user || unreadCount.value === 0) {
    router.push('/notifications');
    return;
  }
  
  try {
    // 先获取所有未读通知的ID
    const response = await notificationApi.getUserNotifications(userStore.user.id);
    if (response.code === 20000 && response.data) {
      const unreadIds = response.data
        .filter((item: any) => !item.isRead)
        .map((item: any) => item.id);
      
      if (unreadIds.length > 0) {
        // 批量标记为已读
        await notificationApi.batchMarkAsRead(unreadIds);
        // 立即更新前端显示
        unreadCount.value = 0;
      }
    }
  } catch (error) {
    console.error('标记已读失败:', error);
  }
  
  router.push('/notifications');
}

onMounted(() => {
  fetchUnreadCount();
  // 每30秒刷新一次未读数量
  refreshTimer = window.setInterval(fetchUnreadCount, 30000);
});

onUnmounted(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
  }
});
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
      <h1 class="navbar-title">智慧停车云平台</h1>
    </div>
    
    <!-- 右侧：通知和用户菜单 -->
    <div class="navbar-right">
      <!-- 通知图标 -->
      <a-badge :count="unreadCount" :offset="[10, 0]">
        <a-button type="text" @click="handleNotificationClick">
          <template #icon>
            <BellOutlined />
          </template>
        </a-button>
      </a-badge>
      
      <!-- 用户下拉菜单 -->
      <a-dropdown v-if="userStore.user">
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
        <a-button type="text" class="user-info-button">
          <img 
            v-if="userStore.user?.avatar" 
            :src="userStore.user.avatar" 
            alt="头像"
            class="user-avatar"
          />
          <span class="user-nickname">{{ userStore.user?.nickname || '用户001' }}</span>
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

.user-info-button {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
}

.user-nickname {
  color: #333;
}
</style>
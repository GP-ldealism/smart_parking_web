<script setup lang="ts">
import { ref, onMounted } from 'vue'
import * as notificationApi from '../api/notification'
import { useUserStore } from '../stores/user'

const userStore = useUserStore()
const notifications = ref([])
const isLoading = ref(false)
const errorMessage = ref('')
const unreadCount = ref(0)

onMounted(async () => {
  await fetchNotifications()
  await fetchUnreadCount()
})

const fetchNotifications = async () => {
  isLoading.value = true
  errorMessage.value = ''
  
  try {
    if (!userStore.user) {
      errorMessage.value = '请先登录'
      return
    }
    
    const response = await notificationApi.getUserNotifications(userStore.user.id)
    
    if (response.code === 20000) {
      notifications.value = response.data
    } else {
      errorMessage.value = response.message || '获取通知失败'
    }
  } catch (error: any) {
    console.error('获取通知失败:', error)
    errorMessage.value = '网络错误，请稍后重试'
  } finally {
    isLoading.value = false
  }
}

const fetchUnreadCount = async () => {
  if (!userStore.user) return
  
  try {
    const response = await notificationApi.getUnreadCount(userStore.user.id)
    
    if (response.code === 20000) {
      unreadCount.value = response.data
    }
  } catch (error) {
    console.error('获取未读消息数失败:', error)
  }
}

const markAsRead = async (notificationId: number) => {
  try {
    const response = await notificationApi.markAsRead(notificationId)
    
    if (response.code === 20000) {
      const notification = notifications.value.find(n => n.id === notificationId)
      if (notification) {
        notification.isRead = 1
        if (unreadCount.value > 0) {
          unreadCount.value--
        }
      }
    }
  } catch (error: any) {
    console.error('标记已读失败:', error)
    alert('标记已读失败')
  }
}

const batchMarkAsRead = async () => {
  if (confirm('确定要标记所有通知为已读吗？')) {
    try {
      const unreadIds = notifications.value
        .filter(n => n.isRead === 0)
        .map(n => n.id)
      
      if (unreadIds.length === 0) {
        alert('没有未读消息')
        return
      }
      
      const response = await notificationApi.batchMarkAsRead(unreadIds)
      
      if (response.code === 20000) {
        notifications.value.forEach(n => {
          if (n.isRead === 0) {
            n.isRead = 1
          }
        })
        unreadCount.value = 0
        alert('已全部标记为已读')
      }
    } catch (error: any) {
      console.error('批量标记已读失败:', error)
      alert('批量标记已读失败')
    }
  }
}

const getReadStatusText = (isRead: number) => {
  return isRead === 0 ? '未读' : '已读'
}

const getReadStatusColor = (isRead: number) => {
  return isRead === 0 ? '#ff4d4f' : '#999'
}

const formatDateTime = (dateTime: string) => {
  return new Date(dateTime).toLocaleString('zh-CN')
}

const getNotificationTypeText = (type: number) => {
  const typeMap = {
    0: '系统通知',
    1: '订单通知',
    2: '优惠券通知',
    3: '活动通知'
  }
  return typeMap[type as keyof typeof typeMap] || '其他通知'
}
</script>

<template>
  <div class="notifications">
    <div class="page-header">
      <h1>消息通知</h1>
      <div class="header-actions">
        <span class="unread-count" v-if="unreadCount > 0">
          未读: {{ unreadCount }}
        </span>
        <button 
          v-if="unreadCount > 0"
          class="action-button"
          @click="batchMarkAsRead"
        >
          全部标为已读
        </button>
      </div>
    </div>
    
    <div v-if="isLoading" class="loading-state">
      <div class="loading-icon">🔄</div>
      <p>正在加载通知...</p>
    </div>
    
    <div v-else-if="errorMessage" class="error-state">
      <div class="error-icon">❌</div>
      <p>{{ errorMessage }}</p>
      <button class="retry-button" @click="fetchNotifications">重新加载</button>
    </div>
    
    <div v-else-if="notifications.length === 0" class="empty-state">
      <div class="empty-icon">📭</div>
      <h3>暂无通知</h3>
      <p>暂时没有新消息</p>
    </div>
    
    <div v-else class="notifications-list">
      <div 
        v-for="notification in notifications" 
        :key="notification.id"
        class="notification-item"
        :class="{ 'notification-unread': notification.isRead === 0 }"
        @click="markAsRead(notification.id)"
      >
        <div class="notification-icon">
          <span v-if="notification.isRead === 0" class="unread-dot"></span>
          <span class="icon">{{ 
            notification.type === 0 ? '📢' : 
            notification.type === 1 ? '📋' : 
            notification.type === 2 ? '🎫' : '🎉' 
          }}</span>
        </div>
        
        <div class="notification-content">
          <div class="notification-header">
            <span class="notification-type">{{ getNotificationTypeText(notification.type) }}</span>
            <span class="notification-time">{{ formatDateTime(notification.createTime) }}</span>
          </div>
          
          <div class="notification-title">
            {{ notification.title }}
          </div>
          
          <div class="notification-message">
            {{ notification.content }}
          </div>
        </div>
        
        <div class="notification-status">
          <span 
            class="status-badge"
            :style="{ backgroundColor: getReadStatusColor(notification.isRead) }"
          >
            {{ getReadStatusText(notification.isRead) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.notifications {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 20px;
}

.page-header h1 {
  margin: 0;
  color: #333;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.unread-count {
  background-color: #ff4d4f;
  color: white;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 500;
}

.action-button {
  padding: 8px 16px;
  background-color: #1890ff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
}

.action-button:hover {
  background-color: #40a9ff;
}

.loading-state,
.error-state,
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.loading-icon,
.error-icon,
.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.retry-button {
  margin-top: 20px;
  padding: 10px 24px;
  background-color: #1890ff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
}

.retry-button:hover {
  background-color: #40a9ff;
}

.notifications-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.notification-item {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 20px;
  display: flex;
  align-items: flex-start;
  gap: 16px;
  cursor: pointer;
  transition: all 0.3s;
}

.notification-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.notification-item.notification-unread {
  border-left: 4px solid #ff4d4f;
}

.notification-icon {
  position: relative;
  font-size: 24px;
  width: 40px;
  text-align: center;
}

.unread-dot {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 8px;
  height: 8px;
  background-color: #ff4d4f;
  border-radius: 50%;
  border: 2px solid white;
}

.notification-content {
  flex: 1;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.notification-type {
  font-size: 14px;
  color: #f2ac51;
  font-weight: 500;
}

.notification-time {
  font-size: 12px;
  color: #999;
}

.notification-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.notification-message {
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.notification-status {
  align-self: flex-start;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  color: white;
  font-size: 12px;
  font-weight: 500;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .notification-item {
    padding: 16px;
    gap: 12px;
  }
  
  .notification-title {
    font-size: 14px;
  }
  
  .notification-message {
    font-size: 12px;
  }
}
</style>

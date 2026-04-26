<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useUserStore } from '../stores/user'
import { updateUserInfo } from '../api/user'
import { message } from 'ant-design-vue'

const userStore = useUserStore();
const isLoading = ref(false);
const isEditing = ref(false);

const formData = ref({
  nickname: '',
  phone: '',
  email: '',
  avatar: ''
})

onMounted(() => {
  if (userStore.user) {
    formData.value = {
      nickname: userStore.user.nickname || '',
      phone: userStore.user.phone || '',
      email: userStore.user.email || '',
      avatar: userStore.user.avatar || ''
    }
  }
})

const handleEdit = () => {
  isEditing.value = true
}

const handleCancel = () => {
  isEditing.value = false
  if (userStore.user) {
    formData.value = {
      nickname: userStore.user.nickname || '',
      phone: userStore.user.phone || '',
      email: userStore.user.email || '',
      avatar: userStore.user.avatar || ''
    }
  }
}

const handleSave = async () => {
  isLoading.value = true
  
  try {
    const response = await updateUserInfo(userStore.user?.id, formData.value)
    userStore.user = {
      ...userStore.user,
      nickname: formData.value.nickname,
      phone: formData.value.phone
    }
    
    isEditing.value = false
    message.success('个人资料更新成功')
  } catch (error: any) {
    console.error('更新失败:', error)
    message.error(error.message || '更新失败，请稍后重试')
  } finally {
    isLoading.value = false
  }
}

const getRoleText = (role: number) => {
  const roleMap = {
    0: '普通用户',
    1: '管理员',
    2: '停车场管理员'
  }
  return roleMap[role as keyof typeof roleMap] || '未知角色'
}

const getStatusText = (status: number) => {
  return status === 0 ? '正常' : '禁用'
}

const getStatusColor = (status: number) => {
  return status === 0 ? '#4CAF50' : '#F44336'
}

const getStatusTagColor = (status: number) => {
  return status === 0 ? 'green' : 'red'
}
</script>

<template>
  <div class="user-profile">
    <div class="page-header">
      <h1>个人资料</h1>
      <a-button 
        v-if="!isEditing"
        type="primary"
        @click="handleEdit"
      >
        编辑资料
      </a-button>
    </div>
    
    <a-empty v-if="!userStore.user" description="请先登录">
      <router-link to="/login">
        <a-button type="primary">去登录</a-button>
      </router-link>
    </a-empty>
    
    <div v-else class="profile-card">
      <div class="profile-header">
        <div class="avatar-section">
          <div class="avatar">
            <img 
              v-if="formData.avatar" 
              :src="formData.avatar" 
              alt="头像"
              class="avatar-image"
            />
            <div v-else class="avatar-placeholder">
              {{ userStore.user.username?.charAt(0)?.toUpperCase() || 'U' }}
            </div>
          </div>
          <div class="user-info">
            <h2>{{ userStore.user.username }}</h2>
            <p class="user-role">{{ getRoleText(userStore.user.role) }}</p>
          </div>
        </div>
      </div>
      
      <a-form class="profile-content">
        <a-form-item label="用户名">
          <span>{{ userStore.user.username }}</span>
        </a-form-item>
        
        <a-form-item label="昵称">
          <a-input
            v-if="isEditing"
            v-model:value="formData.nickname"
            placeholder="请输入昵称"
          />
          <span v-else>{{ formData.nickname || '未设置' }}</span>
        </a-form-item>
        
        <a-form-item label="手机号码">
          <a-input
            v-if="isEditing"
            v-model:value="formData.phone"
            placeholder="请输入手机号码"
          />
          <span v-else>{{ formData.phone || '未设置' }}</span>
        </a-form-item>
        
        <a-form-item label="邮箱">
          <a-input
            v-if="isEditing"
            v-model:value="formData.email"
            placeholder="请输入邮箱"
          />
          <span v-else>{{ formData.email || '未设置' }}</span>
        </a-form-item>
        
        <a-form-item label="注册时间">
          <span>{{ userStore.user.createTime ? new Date(userStore.user.createTime).toLocaleDateString('zh-CN') : '未知' }}</span>
        </a-form-item>
        
        <a-form-item label="账户状态">
          <a-tag :color="getStatusTagColor(userStore.user.status || 0)">
            {{ getStatusText(userStore.user.status || 0) }}
          </a-tag>
        </a-form-item>
      </a-form>
      
      <div v-if="isEditing" class="form-actions">
        <a-space>
          <a-button @click="handleCancel" :disabled="isLoading">取消</a-button>
          <a-button type="primary" @click="handleSave" :loading="isLoading">保存</a-button>
        </a-space>
      </div>
    </div>
  </div>
</template>

<style scoped>
.user-profile {
  max-width: 800px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.page-header h1 {
  margin: 0;
  color: #333;
}

.action-button {
  padding: 8px 16px;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  text-decoration: none;
  display: inline-block;
  text-align: center;
  transition: all 0.3s;
}

.edit-button {
  background-color: #00C8CF;
  color: white;
}

.edit-button:hover {
  background-color: #009A9F;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.profile-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 30px;
}

.profile-header {
  margin-bottom: 30px;
}

.avatar-section {
  display: flex;
  align-items: center;
  gap: 20px;
}

.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  overflow: hidden;
  background-color: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  font-size: 32px;
  font-weight: bold;
  color: #999;
}

.user-info h2 {
  margin: 0 0 8px 0;
  color: #333;
}

.user-role {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.profile-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #333;
}

.form-input {
  width: 100%;
  padding: 10px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 14px;
}

.form-input:focus {
  outline: none;
  border-color: #f2ac51;
  box-shadow: 0 0 0 2px rgba(242, 172, 81, 0.2);
}

.form-value {
  padding: 10px 0;
  color: #666;
  font-size: 14px;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  color: white;
  font-size: 12px;
  font-weight: 500;
}

.form-actions {
  display: flex;
  gap: 10px;
  margin-top: 30px;
}

.cancel-button {
  background-color: #f5f5f5;
  color: #666;
}

.cancel-button:hover {
  background-color: #e6e6e6;
}

.save-button {
  background-color: #52c41a;
  color: white;
}

.save-button:hover {
  background-color: #73d13d;
}

.save-button:disabled {
  background-color: #d9d9d9;
  cursor: not-allowed;
}

.error-message {
  margin-top: 20px;
  padding: 12px;
  background-color: #fff1f0;
  color: #ff4d4f;
  border-radius: 6px;
  font-size: 14px;
}

.success-message {
  margin-top: 20px;
  padding: 12px;
  background-color: #f6ffed;
  color: #52c41a;
  border-radius: 6px;
  font-size: 14px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .profile-card {
    padding: 20px;
  }
  
  .avatar-section {
    flex-direction: column;
    text-align: center;
  }
  
  .profile-content {
    grid-template-columns: 1fr;
  }
}
</style>

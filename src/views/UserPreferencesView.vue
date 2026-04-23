<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getUserPreference, updateUserPreference, type UserPreference } from '../api/userPreference'
import { useUserStore } from '../stores/user'
import { message } from 'ant-design-vue'

const userStore = useUserStore()
const loading = ref(false)
const saving = ref(false)
const formState = ref<UserPreference>({
  preferDistance: 1000,
  preferPrice: 0,
  preferType: 0
})

onMounted(() => {
  fetchPreference()
})

const fetchPreference = async () => {
  if (!userStore.user?.id) {
    message.error('用户未登录')
    return
  }

  loading.value = true
  try {
    const response = await getUserPreference(userStore.user.id)
    if (response.code === 20000) {
      formState.value = response.data as unknown as UserPreference
    } else {
      message.error('获取偏好设置失败')
    }
  } catch (error: any) {
    message.error('获取偏好设置失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const handleSubmit = async () => {
  if (!userStore.user?.id) {
    message.error('用户未登录')
    return
  }

  saving.value = true
  try {
    const response = await updateUserPreference(userStore.user.id, formState.value)
    if (response.code === 20000) {
      message.success('偏好设置保存成功')
      fetchPreference()
    } else {
      message.error(response.message || '保存偏好设置失败')
    }
  } catch (error: any) {
    message.error('保存偏好设置失败: ' + (error.message || '未知错误'))
  } finally {
    saving.value = false
  }
}

const handleReset = () => {
  formState.value = {
    preferDistance: 1000,
    preferPrice: 0,
    preferType: 0
  }
}

const distanceOptions = [
  { value: 500, label: '500米' },
  { value: 1000, label: '1公里' },
  { value: 2000, label: '2公里' },
  { value: 3000, label: '3公里' },
  { value: 5000, label: '5公里' }
]

const priceOptions = [
  { value: 0, label: '便宜优先' },
  { value: 1, label: '距离优先' }
]

const typeOptions = [
  { value: 0, label: '普通车位' },
  { value: 1, label: '新能源车位' },
  { value: 2, label: 'VIP车位' }
]
</script>

<template>
  <div class="user-preferences">
    <div class="page-header">
      <h1>偏好设置</h1>
      <p class="page-desc">设置您的停车偏好，系统将根据您的偏好为您推荐最合适的停车场</p>
    </div>

    <div class="preference-card" v-loading="loading">
      <div class="card-title">停车偏好设置</div>

      <div class="preference-form">
        <div class="form-item">
          <label>最大距离</label>
          <div class="form-desc">选择您愿意前往停车的最大距离</div>
          <div class="radio-group">
            <div
              v-for="option in distanceOptions"
              :key="option.value"
              class="radio-item"
              :class="{ active: formState.preferDistance === option.value }"
              @click="formState.preferDistance = option.value"
            >
              {{ option.label }}
            </div>
          </div>
        </div>

        <div class="form-item">
          <label>推荐策略</label>
          <div class="form-desc">选择停车场的推荐优先级</div>
          <div class="radio-group">
            <div
              v-for="option in priceOptions"
              :key="option.value"
              class="radio-item"
              :class="{ active: formState.preferPrice === option.value }"
              @click="formState.preferPrice = option.value"
            >
              {{ option.label }}
            </div>
          </div>
        </div>

        <div class="form-item">
          <label>车位类型偏好</label>
          <div class="form-desc">选择您偏好的车位类型</div>
          <div class="radio-group">
            <div
              v-for="option in typeOptions"
              :key="option.value"
              class="radio-item"
              :class="{ active: formState.preferType === option.value }"
              @click="formState.preferType = option.value"
            >
              {{ option.label }}
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button class="reset-btn" @click="handleReset">重置</button>
          <button class="submit-btn" @click="handleSubmit" :disabled="saving">
            {{ saving ? '保存中...' : '保存设置' }}
          </button>
        </div>
      </div>
    </div>

    <div class="info-card">
      <div class="card-title">偏好说明</div>
      <div class="info-list">
        <div class="info-item">
          <span class="info-icon">📍</span>
          <div class="info-content">
            <div class="info-label">最大距离</div>
            <div class="info-desc">系统只会为您推荐在此距离范围内的停车场</div>
          </div>
        </div>
        <div class="info-item">
          <span class="info-icon">💰</span>
          <div class="info-content">
            <div class="info-label">推荐策略</div>
            <div class="info-desc">便宜优先：优先推荐费率较低的停车场<br/>距离优先：优先推荐距离较近的停车场</div>
          </div>
        </div>
        <div class="info-item">
          <span class="info-icon">🚗</span>
          <div class="info-content">
            <div class="info-label">车位类型</div>
            <div class="info-desc">根据您的车型选择合适的车位类型，如需充电桩可选择新能源车位</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.user-preferences {
  max-width: 800px;
  margin: 0 auto;
  padding: 24px;
}

.page-header {
  margin-bottom: 30px;
}

.page-header h1 {
  margin: 0 0 8px 0;
  color: #333;
  font-size: 24px;
}

.page-desc {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.preference-card,
.info-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.preference-form {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.form-item {
  display: flex;
  flex-direction: column;
}

.form-item > label {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.form-desc {
  font-size: 13px;
  color: #999;
  margin-bottom: 12px;
}

.radio-group {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.radio-item {
  padding: 10px 20px;
  border: 2px solid #e8e8e8;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 14px;
  color: #666;
}

.radio-item:hover {
  border-color: #1890ff;
  color: #1890ff;
}

.radio-item.active {
  border-color: #1890ff;
  background-color: #e6f7ff;
  color: #1890ff;
  font-weight: 500;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 16px;
  padding-top: 24px;
  border-top: 1px solid #f0f0f0;
}

.reset-btn {
  padding: 10px 24px;
  border: 1px solid #d9d9d9;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  color: #666;
  transition: all 0.3s;
}

.reset-btn:hover {
  color: #ff4d4f;
  border-color: #ff4d4f;
}

.submit-btn {
  padding: 10px 24px;
  border: none;
  background: linear-gradient(135deg, #1890ff 0%, #40a9ff 100%);
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  color: white;
  font-weight: 500;
  transition: all 0.3s;
}

.submit-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #40a9ff 0%, #1890ff 100%);
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.3);
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.info-item {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.info-icon {
  font-size: 24px;
  line-height: 1;
}

.info-content {
  flex: 1;
}

.info-label {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;
}

.info-desc {
  font-size: 13px;
  color: #666;
  line-height: 1.6;
}

@media (max-width: 768px) {
  .user-preferences {
    padding: 16px;
  }

  .radio-group {
    flex-direction: column;
  }

  .radio-item {
    text-align: center;
  }

  .form-actions {
    flex-direction: column;
  }

  .reset-btn,
  .submit-btn {
    width: 100%;
  }
}
</style>
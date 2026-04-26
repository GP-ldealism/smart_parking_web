<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useUserStore } from '../stores/user'
import { getUserPlates, addUserPlate, deleteUserPlate, setDefaultPlate, type UserPlate } from '../api/userPlate'
import { Modal, message } from 'ant-design-vue'

const userStore = useUserStore()
const plates = ref<UserPlate[]>([])
const loading = ref(false)
const modalVisible = ref(false)
const formState = ref({
  plateNumber: '',
  plateType: 0
})

onMounted(() => {
  fetchPlates()
})

const fetchPlates = async () => {
  if (!userStore.user?.id) {
    message.error('用户未登录')
    return
  }

  loading.value = true
  try {
    const response = await getUserPlates(userStore.user.id)
    if (response.code === 20000) {
      plates.value = response.data
    } else {
      message.error(response.message || '获取车牌列表失败')
    }
  } catch (error: any) {
    message.error('获取车牌列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const openAddModal = () => {
  formState.value = {
    plateNumber: '',
    plateType: 0
  }
  modalVisible.value = true
}

const handleAddPlate = async () => {
  if (!formState.value.plateNumber) {
    message.error('请输入车牌号')
    return
  }

  if (!userStore.user?.id) {
    message.error('用户未登录')
    return
  }

  loading.value = true
  try {
    const response = await addUserPlate(userStore.user.id, {
      plateNumber: formState.value.plateNumber,
      plateType: formState.value.plateType,
      isDefault: plates.value.length === 0 ? 1 : 0,
      status: 1
    })
    if (response.code === 20000) {
      message.success('添加车牌成功')
      modalVisible.value = false
      fetchPlates()
    } else {
      message.error(response.message || '添加车牌失败')
    }
  } catch (error: any) {
    message.error('添加车牌失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const handleDeletePlate = (plate: UserPlate) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除车牌 "${plate.plateNumber}" 吗？`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await deleteUserPlate(plate.id!)
        if (response.code === 20000) {
          message.success('删除车牌成功')
          fetchPlates()
        } else {
          message.error(response.message || '删除车牌失败')
        }
      } catch (error: any) {
        message.error('删除车牌失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleSetDefault = async (plate: UserPlate) => {
  try {
    const response = await setDefaultPlate(plate.id!)
    if (response.code === 20000) {
      message.success('设置默认车牌成功')
      fetchPlates()
    } else {
      message.error(response.message || '设置默认车牌失败')
    }
  } catch (error: any) {
    message.error('设置默认车牌失败: ' + (error.message || '未知错误'))
  }
}

const getPlateTypeText = (type: number) => {
  const typeMap = {
    0: '普通车牌',
    1: '新能源车牌',
    2: '特殊车牌'
  }
  return typeMap[type as keyof typeof typeMap] || '未知类型'
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}
</script>

<template>
  <div class="user-plates">
    <div class="page-header">
      <h1>车牌管理</h1>
      <a-button type="primary" @click="openAddModal">添加车牌</a-button>
    </div>

    <a-spin :spinning="loading">
      <a-empty v-if="plates.length === 0 && !loading" description="暂无车牌">
        <template #description>
          <p>添加您的车牌以便快速预订停车位</p>
        </template>
      </a-empty>
      
      <div v-else class="plates-list">
        <div
          v-for="plate in plates"
          :key="plate.id"
          class="plate-card"
          :class="{ 'plate-default': plate.isDefault === 1 }"
        >
          <div class="plate-header">
            <div class="plate-number">{{ plate.plateNumber }}</div>
            <div v-if="plate.isDefault === 1" class="default-badge">默认</div>
          </div>

          <div class="plate-info">
            <div class="info-item">
              <span class="info-label">车牌类型：</span>
              <span class="info-value">{{ getPlateTypeText(plate.plateType || 0) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">添加时间：</span>
              <span class="info-value">{{ formatDate(plate.createTime) }}</span>
            </div>
          </div>

          <div class="plate-actions">
            <button
              v-if="plate.isDefault !== 1"
              class="action-button default-button"
              @click="handleSetDefault(plate)"
            >
              设为默认
            </button>
            <button
              class="action-button delete-button"
              @click="handleDeletePlate(plate)"
            >
              删除
            </button>
          </div>
        </div>
      </div>
    </a-spin>

    <a-modal
      v-model:open="modalVisible"
      title="添加车牌"
      @ok="handleAddPlate"
      ok-text="确认"
      cancel-text="取消"
    >
      <a-form layout="vertical">
        <a-form-item label="车牌号" required>
          <a-input
            v-model:value="formState.plateNumber"
            placeholder="请输入车牌号，如：京A12345"
            maxlength="10"
          />
        </a-form-item>
        <a-form-item label="车牌类型">
          <a-select v-model:value="formState.plateType">
            <a-select-option :value="0">普通车牌</a-select-option>
            <a-select-option :value="1">新能源车牌</a-select-option>
            <a-select-option :value="2">特殊车牌</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.user-plates {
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

.add-button {
  background-color: #00C8CF;
  color: white;
}

.add-button:hover {
  background-color: #009A9F;
}

.loading-state,
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.loading-icon,
.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.plates-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.plate-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border-left: 4px solid #00C8CF;
  transition: all 0.3s;
}

.plate-card.plate-default {
  border-left-color: #4CAF50;
  background: linear-gradient(135deg, #f6ffed 0%, #ffffff 100%);
}

.plate-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.plate-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.plate-number {
  font-size: 24px;
  font-weight: bold;
  color: #333;
  font-family: 'Arial', sans-serif;
  letter-spacing: 2px;
}

.default-badge {
  background-color: #4CAF50;
  color: white;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.plate-info {
  margin-bottom: 16px;
}

.info-item {
  display: flex;
  margin-bottom: 8px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  color: #666;
  width: 80px;
}

.info-value {
  color: #333;
}

.plate-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.action-button {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
}

.default-button {
  background-color: #00C8CF;
  color: white;
}

.default-button:hover {
  background-color: #009A9F;
}

.delete-button {
  background-color: #F44336;
  color: white;
}

.delete-button:hover {
  background-color: #d32f2f;
}

.form-item {
  margin-bottom: 16px;
}

.form-item label {
  display: block;
  margin-bottom: 8px;
  color: #333;
  font-weight: 500;
}

.form-item .required {
  color: #ff4d4f;
}

.form-item input,
.form-item select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  box-sizing: border-box;
}

.form-item input:focus,
.form-item select:focus {
  outline: none;
  border-color: #00C8CF;
}

@media (max-width: 768px) {
  .plate-card {
    padding: 16px;
  }

  .plate-number {
    font-size: 20px;
  }

  .plate-actions {
    flex-direction: column;
  }

  .action-button {
    width: 100%;
  }
}
</style>

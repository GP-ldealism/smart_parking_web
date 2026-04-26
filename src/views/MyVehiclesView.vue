<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useUserStore } from '../stores/user'
import { getUserPlates, type UserPlate } from '../api/userPlate'
import { message } from 'ant-design-vue'

const userStore = useUserStore()
const vehicles = ref<UserPlate[]>([])
const loading = ref(false)

onMounted(() => {
  fetchVehicles()
})

const fetchVehicles = async () => {
  if (!userStore.user?.id) {
    message.error('用户未登录')
    return
  }

  loading.value = true
  try {
    const response = await getUserPlates(userStore.user.id)
    if (response.code === 20000) {
      vehicles.value = response.data
    } else {
      message.error(response.message || '获取车辆列表失败')
    }
  } catch (error: any) {
    message.error('获取车辆列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const getPlateTypeText = (type?: number) => {
  const typeMap: Record<number, string> = {
    0: '小型汽车',
    1: '大型汽车',
    2: '新能源汽车'
  }
  return typeMap[type as keyof typeof typeMap] || '未知'
}

const getStatusText = (status?: number) => {
  const statusMap: Record<number, string> = {
    0: '禁用',
    1: '正常'
  }
  return statusMap[status as keyof typeof statusMap] || '未知'
}

const getStatusColor = (status?: number) => {
  return status === 1 ? 'success' : 'error'
}
</script>

<template>
  <div class="my-vehicles">
    <div class="page-header">
      <h1>我的车辆</h1>
    </div>

    <a-spin :spinning="loading">
      <div v-if="vehicles.length === 0 && !loading" class="empty-state">
        <a-empty description="暂无车辆信息" />
      </div>

      <div v-else class="vehicles-grid">
        <a-card
          v-for="vehicle in vehicles"
          :key="vehicle.id"
          class="vehicle-card"
          :bordered="true"
        >
          <div class="vehicle-header">
            <div class="plate-number">{{ vehicle.plateNumber }}</div>
            <a-tag :color="getStatusColor(vehicle.status)">
              {{ getStatusText(vehicle.status) }}
            </a-tag>
          </div>
          <div class="vehicle-info">
            <div class="info-item">
              <span class="label">车辆类型：</span>
              <span class="value">{{ getPlateTypeText(vehicle.plateType) }}</span>
            </div>
            <div class="info-item">
              <span class="label">默认车辆：</span>
              <span class="value">{{ vehicle.isDefault === 1 ? '是' : '否' }}</span>
            </div>
            <div v-if="vehicle.createTime" class="info-item">
              <span class="label">添加时间：</span>
              <span class="value">{{ new Date(vehicle.createTime).toLocaleDateString('zh-CN') }}</span>
            </div>
          </div>
        </a-card>
      </div>
    </a-spin>
  </div>
</template>

<style scoped>
.my-vehicles {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 30px;
}

.page-header h1 {
  margin: 0;
  color: #333;
}

.empty-state {
  padding: 60px 20px;
}

.vehicles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

.vehicle-card {
  transition: all 0.3s;
}

.vehicle-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.vehicle-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.plate-number {
  font-size: 24px;
  font-weight: bold;
  color: #00C8CF;
}

.vehicle-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-item {
  display: flex;
  justify-content: space-between;
}

.label {
  color: #666;
  font-size: 14px;
}

.value {
  color: #333;
  font-size: 14px;
  font-weight: 500;
}
</style>

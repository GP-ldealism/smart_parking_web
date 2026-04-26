<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useUserStore } from '../stores/user'
import * as recommendationApi from '../api/recommendation'
import { getAvailablePlates, type UserPlate } from '../api/userPlate'
import { getFreeSpaces } from '../api/parking'
import { createOrder } from '../api/order'
import { message } from 'ant-design-vue'
import type { RecommendationResult } from '../api/recommendation'

const userStore = useUserStore()
const userLocation = ref({
  longitude: 116.407413,
  latitude: 39.904211
})

const userAddress = ref('正在获取地址...')

const recommendations = ref<RecommendationResult[]>([])
const isLoading = ref(false)
const errorMessage = ref('')
const locationLoading = ref(false)

// 预订相关状态
const vehicleModalVisible = ref(false)
const spaceModalVisible = ref(false)
const availableVehicles = ref<UserPlate[]>([])
const availableSpaces = ref<any[]>([])
const selectedVehicle = ref<UserPlate | null>(null)
const selectedSpace = ref<any>(null)
const selectedParkingLot = ref<any>(null)
const isCreatingOrder = ref(false)

onMounted(() => {
  getCurrentLocation();
})

const getCurrentLocation = () => {
  locationLoading.value = true
  errorMessage.value = ''
  userAddress.value = '正在获取地址...'

  // 使用浏览器地理定位API获取用户位置
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        userLocation.value.longitude = position.coords.longitude
        userLocation.value.latitude = position.coords.latitude
        locationLoading.value = false
        message.success('定位成功，正在为您推荐停车场...')
        fetchAddress()
        fetchRecommendations()
      },
      (error) => {
        locationLoading.value = false
        console.warn('获取位置失败，使用默认位置:', error)
        message.warning('无法获取您的位置，将使用默认位置进行推荐')
        userAddress.value = '默认位置'
        fetchRecommendations()
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  } else {
    locationLoading.value = false
    console.warn('浏览器不支持地理定位，使用默认位置')
    message.warning('您的浏览器不支持定位功能，将使用默认位置进行推荐')
    userAddress.value = '默认位置'
    fetchRecommendations()
  }
}

// 逆地理编码：将经纬度转换为地址
const fetchAddress = async () => {
  try {
    const { longitude, latitude } = userLocation.value
    // 使用OpenStreetMap的Nominatim API进行逆地理编码（免费，无需API Key）
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=zh-CN`
    )
    const data = await response.json()

    if (data.display_name) {
      // 提取主要地址信息（省市区）
      const addressParts = data.display_name.split(',').map((part: string) => part.trim())
      // 取前3-4个部分作为简短地址
      const shortAddress = addressParts.slice(0, 4).join(' · ')
      userAddress.value = shortAddress
    } else {
      userAddress.value = '地址解析失败'
    }
  } catch (error) {
    console.error('地址解析失败:', error)
    userAddress.value = '地址解析失败'
  }
}

const fetchRecommendations = async () => {
  isLoading.value = true
  errorMessage.value = ''
  
  try {
    const params: any = {
      longitude: userLocation.value.longitude,
      latitude: userLocation.value.latitude
    }
    
    // 如果用户已登录，传递userId
    if (userStore.user) {
      params.userId = userStore.user.id
    }
    
    const response = await recommendationApi.getRecommendations(params)
    
    if (response.code === 20000) {
      recommendations.value = response.data
    } else {
      errorMessage.value = response.message || '获取推荐失败'
    }
  } catch (error: any) {
    console.error('获取推荐失败:', error)
    errorMessage.value = '网络错误，请稍后重试'
  } finally {
    isLoading.value = false
  }
}

const formatDistance = (distance: number) => {
  if (distance < 1000) {
    return distance.toFixed(0) + '米'
  } else {
    return (distance / 1000).toFixed(1) + '公里'
  }
}

const formatPrice = (price: number) => {
  return price + '元/小时'
}

const formatFreeSpace = (free: number, total: number) => {
  return `${free}/${total} (${((free / total) * 100).toFixed(1)}%)`
}

const getFreeSpaceColor = (free: number, total: number) => {
  const rate = free / total
  if (rate > 0.5) return '#4CAF50'
  if (rate > 0.2) return '#FF9800'
  return '#F44336'
}

const getScoreColor = (score: number) => {
  if (score >= 80) return '#4CAF50'
  if (score >= 60) return '#FF9800'
  return '#F44336'
}

// 处理预订按钮点击
const handleReserve = async (parkingLot: any) => {
  if (!userStore.user?.id) {
    message.error('请先登录')
    return
  }

  selectedParkingLot.value = parkingLot

  try {
    const response = await getAvailablePlates(userStore.user.id)
    if (response.code === 20000) {
      availableVehicles.value = response.data

      if (availableVehicles.value.length === 0) {
        message.warning('您已无空闲车辆，请先完成或取消现有订单')
        return
      }

      vehicleModalVisible.value = true
    } else {
      message.error(response.message || '获取可用车辆失败')
    }
  } catch (error: any) {
    message.error('获取可用车辆失败: ' + (error.message || '未知错误'))
  }
}

// 选择车辆
const handleSelectVehicle = async (vehicle: UserPlate) => {
  selectedVehicle.value = vehicle
  vehicleModalVisible.value = false

  // 获取该停车场的空闲车位
  try {
    const response = await getFreeSpaces(selectedParkingLot.value.id)
    if (response.code === 20000) {
      availableSpaces.value = response.data

      if (availableSpaces.value.length === 0) {
        message.warning('该停车场暂无空闲车位')
        return
      }

      spaceModalVisible.value = true
    } else {
      message.error(response.message || '获取空闲车位失败')
    }
  } catch (error: any) {
    message.error('获取空闲车位失败: ' + (error.message || '未知错误'))
  }
}

// 选择车位并创建订单
const handleSelectSpace = async (space: any) => {
  selectedSpace.value = space
  spaceModalVisible.value = false

  await createOrderNow()
}

// 创建订单
const createOrderNow = async () => {
  if (!selectedVehicle.value || !selectedSpace.value || !selectedParkingLot.value) {
    message.error('请选择车辆和车位')
    return
  }

  isCreatingOrder.value = true

  try {
    const response = await createOrder({
      userId: userStore.user!.id,
      parkingLotId: selectedParkingLot.value.id,
      spaceNo: selectedSpace.value.spaceNo,
      plateNumber: selectedVehicle.value.plateNumber,
      type: 0
    })

    if (response.code === 20000) {
      message.success('预订成功！')
      // 刷新推荐列表
      fetchRecommendations()
    } else {
      message.error(response.message || '预订失败')
    }
  } catch (error: any) {
    message.error('预订失败: ' + (error.message || '未知错误'))
  } finally {
    isCreatingOrder.value = false
  }
}

// 取消预订流程
const handleCancelReserve = () => {
  vehicleModalVisible.value = false
  spaceModalVisible.value = false
  selectedVehicle.value = null
  selectedSpace.value = null
  selectedParkingLot.value = null
}
</script>

<template>
  <div class="recommendations">
    <div class="page-header">
      <h1>智能推荐</h1>
      <div class="location-info">
        <span class="location-icon"></span>
        <span v-if="locationLoading">正在获取位置...</span>
        <span v-else>
          {{ userAddress }}
          <span class="coordinates">({{ userLocation.longitude.toFixed(4) }}, {{ userLocation.latitude.toFixed(4) }})</span>
        </span>
      </div>
    </div>

    <div v-if="locationLoading" class="loading-state">
      <div class="loading-icon"></div>
      <p>正在获取您的位置信息...</p>
    </div>

    <div v-else-if="isLoading" class="loading-state">
      <div class="loading-icon"></div>
      <p>正在为您寻找最佳停车场...</p>
    </div>

    <div v-else-if="errorMessage" class="error-state">
      <div class="error-icon"></div>
      <p>{{ errorMessage }}</p>
      <button class="retry-button" @click="fetchRecommendations">
        重新加载
      </button>
    </div>

    <div v-else-if="recommendations.length === 0" class="empty-state">
      <div class="empty-icon"></div>
      <h3>暂无推荐结果</h3>
      <p>请检查您的位置信息或稍后再试</p>
    </div>
    
    <div v-else class="recommendations-list">
      <div class="recommendation-card" v-for="(recommendation, index) in recommendations" :key="recommendation.id">
        <div class="recommendation-rank">
          <span class="rank-number">{{ index + 1 }}</span>
          <span class="rank-label">推荐</span>
        </div>
        
        <div class="recommendation-content">
          <div class="parking-info">
            <h3>{{ recommendation.name }}</h3>
            <div class="parking-address">{{ recommendation.address }}</div>
            
            <div class="recommendation-reason">
              <span class="reason-label">推荐理由：</span>
              <span class="reason-text">{{ recommendation.reason }}</span>
            </div>
          </div>
          
          <div class="recommendation-stats">
            <div class="stat-item">
              <div class="stat-icon"></div>
              <div class="stat-content">
                <div class="stat-label">距离</div>
                <div class="stat-value">{{ formatDistance(recommendation.distance) }}</div>
              </div>
            </div>
            
            <div class="stat-item">
              <div class="stat-icon"></div>
              <div class="stat-content">
                <div class="stat-label">价格</div>
                <div class="stat-value">{{ formatPrice(recommendation.rate) }}</div>
              </div>
            </div>

            <div class="stat-item">
              <div class="stat-icon"></div>
              <div class="stat-content">
                <div class="stat-label">空闲车位</div>
                <div
                  class="stat-value"
                  :style="{ color: getFreeSpaceColor(recommendation.freeSpace, recommendation.totalSpace) }"
                >
                  {{ formatFreeSpace(recommendation.freeSpace, recommendation.totalSpace) }}
                </div>
              </div>
            </div>

            <div class="stat-item">
              <div class="stat-icon"></div>
              <div class="stat-content">
                <div class="stat-label">推荐分数</div>
                <div 
                  class="stat-value"
                  :style="{ color: getScoreColor(recommendation.score) }"
                >
                  {{ recommendation.score.toFixed(0) }}分
                </div>
              </div>
            </div>
          </div>
          
          <div class="recommendation-actions">
            <a-button type="primary" @click="handleReserve(recommendation)" :loading="isCreatingOrder">
              立即预订
            </a-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 车辆选择弹窗 -->
    <a-modal
      v-model:open="vehicleModalVisible"
      title="选择车辆"
      :footer="null"
      @cancel="handleCancelReserve"
    >
      <div class="vehicle-list">
        <div
          v-for="vehicle in availableVehicles"
          :key="vehicle.id"
          class="vehicle-item"
          @click="handleSelectVehicle(vehicle)"
        >
          <div class="vehicle-plate">{{ vehicle.plateNumber }}</div>
          <div class="vehicle-type">
            {{ vehicle.plateType === 0 ? '小型汽车' : vehicle.plateType === 1 ? '大型汽车' : '新能源汽车' }}
          </div>
        </div>
      </div>
    </a-modal>

    <!-- 车位选择弹窗 -->
    <a-modal
      v-model:open="spaceModalVisible"
      title="选择车位"
      :footer="null"
      @cancel="handleCancelReserve"
    >
      <div class="space-list">
        <div
          v-for="space in availableSpaces"
          :key="space.id"
          class="space-item"
          @click="handleSelectSpace(space)"
        >
          <div class="space-number">{{ space.spaceNo }}</div>
          <div class="space-type">
            {{ space.type === 0 ? '普通车位' : space.type === 1 ? '充电车位' : '无障碍车位' }}
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.recommendations {
  max-width: 1000px;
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

.location-info {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #666;
  font-size: 14px;
}

.location-icon {
  font-size: 16px;
}

.coordinates {
  font-size: 12px;
  color: #999;
  margin-left: 8px;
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

.recommendations-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.recommendation-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  overflow: hidden;
  transition: transform 0.3s, box-shadow 0.3s;
}

.recommendation-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.recommendation-rank {
  background: linear-gradient(135deg, #00C8CF 0%, #009A9F 100%);
  color: white;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 80px;
}

.rank-number {
  font-size: 32px;
  font-weight: bold;
}

.rank-label {
  font-size: 12px;
  margin-top: 4px;
}

.recommendation-content {
  flex: 1;
  padding: 24px;
}

.parking-info {
  margin-bottom: 20px;
}

.parking-info h3 {
  margin: 0 0 8px 0;
  color: #333;
  font-size: 18px;
}

.parking-address {
  color: #666;
  font-size: 14px;
  margin-bottom: 12px;
}

.recommendation-reason {
  display: flex;
  align-items: center;
  gap: 8px;
}

.reason-label {
  font-weight: 500;
  color: #666;
  font-size: 14px;
}

.reason-text {
  color: #1890ff;
  font-size: 14px;
  font-weight: 500;
}

.recommendation-stats {
  display: flex;
  gap: 30px;
  margin-bottom: 20px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stat-icon {
  font-size: 16px;
}

.stat-content {
  display: flex;
  flex-direction: column;
}

.stat-label {
  font-size: 12px;
  color: #666;
}

.stat-value {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.recommendation-actions {
  display: flex;
  gap: 10px;
}

.action-button {
  padding: 8px 20px;
  border-radius: 6px;
  text-decoration: none;
  text-align: center;
  font-weight: 500;
  font-size: 14px;
  transition: all 0.3s;
}

.action-button.primary {
  background-color: #1890ff;
  color: white;
}

.action-button.primary:hover {
  background-color: #40a9ff;
}

.action-button.secondary {
  background-color: white;
  color: #1890ff;
  border: 1px solid #1890ff;
}

.action-button.secondary:hover {
  background-color: #e6f7ff;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .recommendation-card {
    flex-direction: column;
  }
  
  .recommendation-rank {
    flex-direction: row;
    justify-content: flex-start;
    gap: 12px;
    min-width: auto;
    padding: 12px 24px;
  }
  
  .rank-number {
    font-size: 24px;
  }
  
  .recommendation-stats {
    flex-wrap: wrap;
    gap: 20px;
  }
  
  .recommendation-actions {
    flex-direction: column;
  }
  
  .action-button {
    width: 100%;
  }
}

.vehicle-list,
.space-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.vehicle-item,
.space-item {
  padding: 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.vehicle-item:hover,
.space-item:hover {
  border-color: #00C8CF;
  background-color: #f0fdfd;
}

.vehicle-plate,
.space-number {
  font-size: 18px;
  font-weight: bold;
  color: #333;
}

.vehicle-type,
.space-type {
  font-size: 14px;
  color: #666;
}
</style>
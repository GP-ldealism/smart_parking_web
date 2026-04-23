<template>
  <div class="parking-lot-detail">
    <div v-if="parkingStore.selectedLot" class="parking-lot-info">
      <div class="back-button">
        <router-link to="/parking-lots" class="back-link">
          ← 返回列表
        </router-link>
      </div>
      
      <h1>{{ parkingStore.selectedLot.name }}</h1>
      
      <div class="basic-info">
        <div class="info-item">
          <span class="info-label">地址：</span>
          <span class="info-value">{{ parkingStore.selectedLot.address }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">收费标准：</span>
          <span class="info-value">{{ parkingStore.selectedLot.rate }}元/小时</span>
        </div>
        <div class="info-item">
          <span class="info-label">营业时间：</span>
          <span class="info-value">{{ parkingStore.selectedLot.openTime }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">总车位：</span>
          <span class="info-value">{{ parkingStore.selectedLot.totalSpace }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">空闲车位：</span>
          <span class="info-value free-spaces">
            {{ parkingStore.selectedLot.freeSpace }}
          </span>
        </div>
      </div>
    </div>
    
    <div class="spaces-section">
      <h2>车位状态</h2>
      <div class="spaces-grid">
        <div 
          v-for="space in parkingStore.parkingSpaces" 
          :key="space.id"
          class="space-item"
          :class="{ 
            'space-occupied': space.status === 0,
            'space-free': space.status === 1
          }"
          @click="selectSpace(space)"
        >
          <div class="space-info">
            <div class="space-no">{{ space.spaceNo }}</div>
            <div class="space-type">{{ getSpaceTypeText(space.type) }}</div>
            <div 
              class="space-status"
              :style="{ color: getSpaceStatusColor(space.status) }"
            >
              {{ getSpaceStatusText(space.status) }}
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 预订弹窗 -->
    <div v-if="showReserveModal" class="modal-overlay" @click="cancelReserve">
      <div class="modal-content" @click.stop>
        <h3>预订车位</h3>
        <div v-if="selectedSpace" class="reserve-info">
          <div class="reserve-item">
            <span class="reserve-label">停车场：</span>
            <span class="reserve-value">{{ parkingStore.selectedLot?.name }}</span>
          </div>
          <div class="reserve-item">
            <span class="reserve-label">车位编号：</span>
            <span class="reserve-value">{{ selectedSpace.spaceNo }}</span>
          </div>
          <div class="reserve-item">
            <span class="reserve-label">车位类型：</span>
            <span class="reserve-value">{{ getSpaceTypeText(selectedSpace.type) }}</span>
          </div>
          <div class="reserve-item">
            <span class="reserve-label">收费标准：</span>
            <span class="reserve-value">{{ parkingStore.selectedLot?.rate }}元/小时</span>
          </div>
        </div>
        <div class="modal-actions">
          <button class="cancel-button" @click="cancelReserve">取消</button>
          <button class="confirm-button" @click="reserveSpace">确认预订</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useParkingStore } from '../stores/parking'
import { useOrderStore } from '../stores/order'

const route = useRoute()
const router = useRouter()
const parkingStore = useParkingStore()
const orderStore = useOrderStore()

const parkingLotId = computed(() => parseInt(route.params.id as string))
const selectedSpace = ref(null)
const showReserveModal = ref(false)

onMounted(async () => {
  await parkingStore.fetchParkingLotDetail(parkingLotId.value)
  await parkingStore.fetchParkingLotSpaces(parkingLotId.value)
})

const getSpaceStatusText = (status: number) => {
  return status === 1 ? '空闲' : '占用'
}

const getSpaceStatusColor = (status: number) => {
  return status === 1 ? '#52c41a' : '#ff4d4f'
}

const getSpaceTypeText = (type: number) => {
  const typeMap = {
    0: '普通车位',
    1: '新能源车位',
    2: 'VIP车位'
  }
  return typeMap[type as keyof typeof typeMap] || '未知类型'
}

const selectSpace = (space: any) => {
  if (space.status === 1) {
    selectedSpace.value = space
    showReserveModal.value = true
  }
}

const reserveSpace = async () => {
  if (!selectedSpace.value) return
  
  try {
    await orderStore.createOrder({
      parkingLotId: parkingLotId.value,
      spaceNo: selectedSpace.value.spaceNo,
      plateNumber: '京A12345', // 这里应该从用户选择的车牌中获取
      type: selectedSpace.value.type
    })
    
    // 关闭弹窗
    showReserveModal.value = false
    selectedSpace.value = null
    
    // 刷新车位状态
    await parkingStore.fetchParkingLotSpaces(parkingLotId.value)
    
    // 跳转到订单页面
    router.push('/orders')
  } catch (error: any) {
    console.error('预订车位失败:', error)
    alert('预订失败: ' + (error.message || '未知错误'))
  }
}

const cancelReserve = () => {
  showReserveModal.value = false
  selectedSpace.value = null
}
</script>

<style scoped>
.parking-lot-detail {
  max-width: 1200px;
  margin: 0 auto;
}

.back-button {
  margin-bottom: 20px;
}

.back-link {
  color: #1890ff;
  text-decoration: none;
  font-weight: 500;
}

.back-link:hover {
  text-decoration: underline;
}

h1 {
  margin: 0 0 20px 0;
  color: #333;
}

.basic-info {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.info-item {
  display: flex;
  margin-bottom: 12px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-label {
  font-weight: 500;
  color: #666;
  width: 100px;
}

.info-value {
  color: #333;
}

.free-spaces {
  color: #52c41a;
  font-weight: 500;
}

.spaces-section {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.spaces-section h2 {
  margin: 0 0 20px 0;
  color: #333;
}

.spaces-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}

.space-item {
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
}

.space-item:hover {
  transform: translateY(-2px);
}

.space-free {
  border-color: #52c41a;
  background-color: #f6ffed;
}

.space-free:hover {
  border-color: #73d13d;
  background-color: #f0fff4;
}

.space-occupied {
  border-color: #ff4d4f;
  background-color: #fff1f0;
  cursor: not-allowed;
}

.space-no {
  font-weight: bold;
  font-size: 16px;
  color: #333;
  margin-bottom: 4px;
}

.space-type {
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}

.space-status {
  font-size: 12px;
  font-weight: 500;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
}

.modal-content h3 {
  margin: 0 0 20px 0;
  color: #333;
}

.reserve-info {
  margin-bottom: 24px;
}

.reserve-item {
  display: flex;
  margin-bottom: 12px;
}

.reserve-label {
  font-weight: 500;
  color: #666;
  width: 80px;
}

.reserve-value {
  color: #333;
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.cancel-button,
.confirm-button {
  padding: 8px 20px;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.cancel-button {
  background: white;
  color: #666;
  border: 1px solid #d9d9d9;
}

.cancel-button:hover {
  background-color: #f5f5f5;
}

.confirm-button {
  background: #1890ff;
  color: white;
  border: none;
}

.confirm-button:hover {
  background-color: #40a9ff;
}
</style>
<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useOrderStore } from '../stores/order'

const route = useRoute()
const router = useRouter()
const orderStore = useOrderStore()

const orderId = computed(() => parseInt(route.params.id as string))

onMounted(async () => {
  await orderStore.fetchOrderDetail(orderId.value)
})

const getStatusText = (status: number) => {
  const statusMap = {
    0: '进行中',
    1: '已完成',
    2: '已取消'
  }
  return statusMap[status as keyof typeof statusMap] || '未知'
}

const getStatusColor = (status: number) => {
  const colorMap = {
    0: '#faad14',
    1: '#52c41a',
    2: '#ff4d4f'
  }
  return colorMap[status as keyof typeof colorMap] || '#999'
}

const getOrderTypeText = (type: number) => {
  return type === 0 ? '预约' : '临时'
}

const formatAmount = (amount: number) => {
  return amount.toFixed(2) + '元'
}

const formatDateTime = (dateTime: string) => {
  return new Date(dateTime).toLocaleString('zh-CN')
}

const handleCancelOrder = async () => {
  if (confirm('确定要取消这个订单吗？')) {
    try {
      await orderStore.cancelOrder(orderId.value)
      router.push('/orders')
    } catch (error: any) {
      alert('取消失败: ' + (error.message || '未知错误'))
    }
  }
}

const handleCompleteOrder = async () => {
  try {
    // 调用完成并支付接口，获取支付URL
    const payUrl = await orderStore.completeAndPay(orderId.value)
    if (payUrl) {
      // 有支付URL，跳转到支付宝支付页面
      window.open(payUrl, '_blank')
    } else {
      // 无支付URL（免费订单），直接刷新订单详情
      await orderStore.fetchOrderDetail(orderId.value)
      alert('订单已完成（免费）')
    }
  } catch (error: any) {
    alert('操作失败: ' + (error.message || '未知错误'))
  }
}

</script>

<template>
  <div class="order-detail">
    <div class="back-button">
      <router-link to="/orders" class="back-link">
        ← 返回订单列表
      </router-link>
    </div>
    
    <div v-if="orderStore.currentOrder" class="order-info">
      <div class="order-header">
        <h1>订单详情</h1>
        <span 
          class="status-badge"
          :style="{ backgroundColor: getStatusColor(orderStore.currentOrder.status) }"
        >
          {{ getStatusText(orderStore.currentOrder.status) }}
        </span>
      </div>
      
      <div class="order-card">
        <div class="order-basic-info">
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">订单编号：</span>
              <span class="info-value">{{ orderStore.currentOrder.orderNo }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">订单类型：</span>
              <span class="info-value">{{ getOrderTypeText(orderStore.currentOrder.type) }}</span>
            </div>
          </div>
          
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">停车场：</span>
              <span class="info-value">{{ orderStore.currentOrder.parkingLotId }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">车位：</span>
              <span class="info-value">{{ orderStore.currentOrder.spaceNo }}</span>
            </div>
          </div>
          
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">车牌：</span>
              <span class="info-value">{{ orderStore.currentOrder.plateNumber }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">原金额：</span>
              <span class="info-value">{{ formatAmount(orderStore.currentOrder.amount) }}</span>
            </div>
          </div>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">实付金额：</span>
              <span class="info-value amount">{{ orderStore.currentOrder.actualAmount ? formatAmount(orderStore.currentOrder.actualAmount) : formatAmount(orderStore.currentOrder.amount) }}</span>
            </div>
          </div>
        </div>
        
        <div class="order-time-info">
          <h3>时间信息</h3>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">开始时间：</span>
              <span class="info-value">{{ formatDateTime(orderStore.currentOrder.startTime) }}</span>
            </div>
          </div>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">结束时间：</span>
              <span class="info-value">
                {{ orderStore.currentOrder.endTime ? formatDateTime(orderStore.currentOrder.endTime) : '尚未结束' }}
              </span>
            </div>
          </div>
          <div class="info-row">
            <div class="info-item">
              <span class="info-label">停车时长：</span>
              <span class="info-value">
                {{ orderStore.currentOrder.durationMinutes ? orderStore.currentOrder.durationMinutes + '分钟' : '计算中' }}
              </span>
            </div>
          </div>
        </div>
        
        <div class="order-actions">
          <button 
            v-if="orderStore.currentOrder.status === 0"
            class="action-button cancel-button"
            @click="handleCancelOrder"
          >
            取消订单
          </button>
          <button 
            v-if="orderStore.currentOrder.status === 0"
            class="action-button complete-button"
            @click="handleCompleteOrder"
          >
            去支付
          </button>
        </div>
      </div>
    </div>
    
    <div v-else class="loading-state">
      <div class="loading-icon">⏳</div>
      <p>加载中...</p>
    </div>
  </div>
</template>

<style scoped>
.order-detail {
  max-width: 800px;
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

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.order-header h1 {
  margin: 0;
  color: #333;
}

.status-badge {
  padding: 6px 16px;
  border-radius: 16px;
  color: white;
  font-size: 14px;
  font-weight: 500;
}

.order-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 24px;
}

.order-basic-info {
  margin-bottom: 24px;
}

.info-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 16px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-item {
  display: flex;
  align-items: center;
}

.info-label {
  font-weight: 500;
  color: #666;
  width: 80px;
}

.info-value {
  color: #333;
}

.info-value.amount {
  color: #ff4d4f;
  font-weight: bold;
  font-size: 16px;
}

.order-time-info {
  margin-bottom: 24px;
}

.order-time-info h3 {
  margin: 0 0 16px 0;
  color: #333;
  font-size: 16px;
}

.order-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.action-button {
  padding: 10px 24px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  text-decoration: none;
  display: inline-block;
  text-align: center;
  transition: all 0.3s;
}

.cancel-button {
  background-color: #ff4d4f;
  color: white;
}

.cancel-button:hover {
  background-color: #ff7875;
}

.complete-button {
  background-color: #52c41a;
  color: white;
}

.complete-button:hover {
  background-color: #73d13d;
}

.pay-button {
  background-color: #1890ff;
  color: white;
}

.pay-button:hover {
  background-color: #40a9ff;
}

.loading-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.loading-icon {
  font-size: 48px;
  margin-bottom: 20px;
}

/* 响应式设计 */
@media (max-width: 600px) {
  .info-row {
    grid-template-columns: 1fr;
  }
  
  .order-actions {
    flex-direction: column;
  }
  
  .action-button {
    width: 100%;
  }
}
</style>
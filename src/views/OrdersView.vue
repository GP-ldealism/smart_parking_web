<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useOrderStore } from '../stores/order'

const orderStore = useOrderStore()
const statusFilter = ref('') // '', '0', '1', '2'
const searchKeyword = ref('')

onMounted(async () => {
  await orderStore.fetchOrders()
})

const filteredOrders = computed(() => {
  let orders = [...orderStore.orders]
  
  // 状态过滤
  if (statusFilter.value) {
    orders = orders.filter(order => order.status.toString() === statusFilter.value)
  }
  
  // 搜索过滤
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    orders = orders.filter(order => 
      order.orderNo.toLowerCase().includes(keyword) ||
      order.plateNumber.toLowerCase().includes(keyword)
    )
  }
  
  return orders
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

const formatAmount = (amount: number | null | undefined) => {
  return amount ? amount.toFixed(2) + '元' : '-'
}

const formatDateTime = (dateTime: string | null | undefined) => {
  return dateTime ? new Date(dateTime).toLocaleString('zh-CN') : '-'
}

const handleCancelOrder = async (orderId: number) => {
  if (confirm('确定要取消这个订单吗？')) {
    try {
      await orderStore.cancelOrder(orderId)
      alert('订单已取消')
    } catch (error: any) {
      alert('取消失败: ' + (error.message || '未知错误'))
    }
  }
}

const handleCompleteOrder = async (orderId: number) => {
  if (confirm('确定要完成这个订单吗？')) {
    try {
      await orderStore.completeOrder(orderId)
      alert('订单已完成')
    } catch (error: any) {
      alert('完成失败: ' + (error.message || '未知错误'))
    }
  }
}
</script>

<template>
  <div class="orders">
    <div class="page-header">
      <h1>我的订单</h1>
      <div class="filter-controls">
        <input
          type="text"
          v-model="searchKeyword"
          placeholder="搜索订单编号或车牌..."
          class="search-input"
        />
        <select v-model="statusFilter" class="status-select">
          <option value="">全部状态</option>
          <option value="0">进行中</option>
          <option value="1">已完成</option>
          <option value="2">已取消</option>
        </select>
      </div>
    </div>
    
    <div class="orders-table">
      <table>
        <thead>
          <tr>
            <th>订单编号</th>
            <th>停车场</th>
            <th>车牌</th>
            <th>车位</th>
            <th>订单类型</th>
            <th>开始时间</th>
            <th>结束时间</th>
            <th>时长(分钟)</th>
            <th>金额</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="filteredOrders.length === 0">
            <td colspan="11" class="no-data">暂无订单记录</td>
          </tr>
          <tr v-for="order in filteredOrders" :key="order.id">
            <td>{{ order.orderNo }}</td>
            <td>{{ order.parkingLotId }}</td>
            <td>{{ order.plateNumber || '-' }}</td>
            <td>{{ order.spaceNo || '-' }}</td>
            <td>{{ getOrderTypeText(order.type) }}</td>
            <td>{{ formatDateTime(order.startTime) }}</td>
            <td>{{ order.endTime ? formatDateTime(order.endTime) : '-' }}</td>
            <td>{{ order.durationMinutes || '-' }}</td>
            <td>{{ formatAmount(order.amount) }}</td>
            <td>
              <span 
                class="status-badge"
                :style="{ backgroundColor: getStatusColor(order.status) }"
              >
                {{ getStatusText(order.status) }}
              </span>
            </td>
            <td class="order-actions">
              <router-link :to="`/orders/${order.id}`" class="action-button view-button">
                详情
              </router-link>
              <button 
                v-if="order.status === 0"
                class="action-button cancel-button"
                @click="handleCancelOrder(order.id)"
              >
                取消
              </button>
              <button 
                v-if="order.status === 0"
                class="action-button complete-button"
                @click="handleCompleteOrder(order.id)"
              >
                完成
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.orders {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 20px;
}

.page-header h1 {
  margin: 0;
  color: #333;
}

.filter-controls {
  display: flex;
  gap: 10px;
  align-items: center;
}

.search-input {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 14px;
  width: 300px;
}

.status-select {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 14px;
  background-color: white;
}

.orders-table {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.orders-table table {
  width: 100%;
  border-collapse: collapse;
}

.orders-table th,
.orders-table td {
  padding: 16px;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
}

.orders-table th {
  background-color: #f5f7fa;
  font-weight: 600;
  color: #333;
  white-space: nowrap;
}

.no-data {
  text-align: center;
  color: #999;
  padding: 60px;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  color: white;
  font-size: 12px;
  font-weight: 500;
}

.order-actions {
  display: flex;
  gap: 8px;
}

.action-button {
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  text-decoration: none;
  display: inline-block;
  text-align: center;
  transition: all 0.3s;
}

.view-button {
  background-color: #f2ac51;
  color: white;
}

.view-button:hover {
  background-color: #f5c57c;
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

/* 响应式设计 */
@media (max-width: 1200px) {
  .orders-table {
    overflow-x: auto;
  }
  
  .orders-table table {
    min-width: 1200px;
  }
}
</style>
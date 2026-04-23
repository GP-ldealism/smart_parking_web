<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useUserStore } from '../stores/user'
import { useParkingStore } from '../stores/parking'
import { useOrderStore } from '../stores/order'

const userStore = useUserStore()
const parkingStore = useParkingStore()
const orderStore = useOrderStore()

const orderStats = ref({
  total: 0,
  pending: 0,
  completed: 0,
  canceled: 0
})

const parkingStats = ref({
  totalLots: 0,
  totalSpaces: 0,
  freeSpaces: 0
})

const recentOrders = ref([])

onMounted(async () => {
  await loadDashboardData()
})

const loadDashboardData = async () => {
  try {
    // 获取停车场数据
    await parkingStore.fetchParkingLots()
    
    // 获取订单数据
    await orderStore.fetchOrders()
    
    // 计算统计数据
    calculateStats()
    
    // 获取最近订单
    loadRecentOrders()
  } catch (error) {
    console.error('加载仪表盘数据失败:', error)
  }
}

const calculateStats = () => {
  // 计算订单统计
  const orders = orderStore.orders
  orderStats.value = {
    total: orders.length,
    pending: orders.filter(order => order.status === 0).length,
    completed: orders.filter(order => order.status === 1).length,
    canceled: orders.filter(order => order.status === 2).length
  }
  
  // 计算停车场统计
  const parkingLots = parkingStore.parkingLots
  parkingStats.value = {
    totalLots: parkingLots.length,
    totalSpaces: parkingLots.reduce((sum, lot) => sum + lot.totalSpace, 0),
    freeSpaces: parkingLots.reduce((sum, lot) => sum + lot.freeSpace, 0)
  }
}

const loadRecentOrders = () => {
  // 获取最近5个订单
  recentOrders.value = orderStore.orders
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
    .slice(0, 5)
}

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
</script>

<template>
  <div class="dashboard">
    <!-- 欢迎信息 -->
    <div class="welcome-section">
      <h1>欢迎回来，{{ userStore.user?.nickname }}</h1>
      <p>今天是 {{ new Date().toLocaleDateString('zh-CN') }}，祝您停车愉快！</p>
    </div>
    
    <!-- 统计卡片 -->
    <div class="stats-cards">
      <div class="stat-card">
        <div class="stat-icon order-icon">📋</div>
        <div class="stat-content">
          <div class="stat-number">{{ orderStats.total }}</div>
          <div class="stat-label">总订单数</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon parking-icon">🅿️</div>
        <div class="stat-content">
          <div class="stat-number">{{ parkingStats.totalLots }}</div>
          <div class="stat-label">停车场数</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon space-icon">🚗</div>
        <div class="stat-content">
          <div class="stat-number">{{ parkingStats.freeSpaces }}</div>
          <div class="stat-label">空闲车位</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon status-icon">✅</div>
        <div class="stat-content">
          <div class="stat-number">{{ orderStats.completed }}</div>
          <div class="stat-label">已完成订单</div>
        </div>
      </div>
    </div>
    
    <!-- 订单统计 -->
    <div class="order-stats">
      <h2>订单统计</h2>
      <div class="order-stats-grid">
        <div class="order-stat-item">
          <div class="order-stat-value">{{ orderStats.pending }}</div>
          <div class="order-stat-label">进行中</div>
        </div>
        <div class="order-stat-item">
          <div class="order-stat-value">{{ orderStats.completed }}</div>
          <div class="order-stat-label">已完成</div>
        </div>
        <div class="order-stat-item">
          <div class="order-stat-value">{{ orderStats.canceled }}</div>
          <div class="order-stat-label">已取消</div>
        </div>
      </div>
    </div>
    
    <!-- 最近订单 -->
    <div class="recent-orders">
      <h2>最近订单</h2>
      <div class="orders-table">
        <table>
          <thead>
            <tr>
              <th>订单编号</th>
              <th>停车场</th>
              <th>车牌</th>
              <th>开始时间</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="recentOrders.length === 0">
              <td colspan="5" class="no-data">暂无订单记录</td>
            </tr>
            <tr v-for="order in recentOrders" :key="order.id">
              <td>{{ order.orderNo }}</td>
              <td>{{ order.parkingLotId }}</td>
              <td>{{ order.plateNumber }}</td>
              <td>{{ new Date(order.startTime).toLocaleString('zh-CN') }}</td>
              <td>
                <span 
                  class="status-badge"
                  :style="{ backgroundColor: getStatusColor(order.status) }"
                >
                  {{ getStatusText(order.status) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    
    <!-- 停车场状态 -->
    <div class="parking-status">
      <h2>停车场状态</h2>
      <div class="parking-lots-grid">
        <div 
          v-for="lot in parkingStore.parkingLots" 
          :key="lot.id"
          class="parking-lot-card"
        >
          <h3>{{ lot.name }}</h3>
          <div class="parking-lot-info">
            <div class="info-item">
              <span class="info-label">地址：</span>
              <span class="info-value">{{ lot.address }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">总车位：</span>
              <span class="info-value">{{ lot.totalSpace }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">空闲车位：</span>
              <span class="info-value" :class="{ 'free-spaces': lot.freeSpace > 0 }">
                {{ lot.freeSpace }}
              </span>
            </div>
            <div class="info-item">
              <span class="info-label">收费标准：</span>
              <span class="info-value">{{ lot.rate }}元/小时</span>
            </div>
          </div>
          <div class="parking-lot-actions">
            <router-link :to="`/parking-lots/${lot.id}`" class="action-button">
              查看详情
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
}

.welcome-section {
  background: linear-gradient(135deg, #f2ac51 0%, #f5c57c 100%);
  color: white;
  padding: 40px;
  border-radius: 12px;
  margin-bottom: 30px;
}

.welcome-section h1 {
  margin: 0 0 10px 0;
  font-size: 28px;
}

.welcome-section p {
  margin: 0;
  opacity: 0.9;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 20px;
}

.stat-icon {
  font-size: 48px;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 32px;
  font-weight: bold;
  color: #333;
}

.stat-label {
  color: #666;
  font-size: 14px;
}

.order-stats {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.order-stats h2 {
  margin: 0 0 20px 0;
  color: #333;
}

.order-stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.order-stat-item {
  text-align: center;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.order-stat-value {
  font-size: 36px;
  font-weight: bold;
  color: #f2ac51;
}

.order-stat-label {
  color: #666;
  margin-top: 8px;
}

.recent-orders,
.parking-status {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.recent-orders h2,
.parking-status h2 {
  margin: 0 0 20px 0;
  color: #333;
}

.orders-table table {
  width: 100%;
  border-collapse: collapse;
}

.orders-table th,
.orders-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
}

.orders-table th {
  background-color: #f5f7fa;
  font-weight: 600;
  color: #333;
}

.no-data {
  text-align: center;
  color: #999;
  padding: 40px;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  color: white;
  font-size: 12px;
  font-weight: 500;
}

.parking-lots-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.parking-lot-card {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 20px;
}

.parking-lot-card h3 {
  margin: 0 0 15px 0;
  color: #333;
}

.parking-lot-info {
  margin-bottom: 20px;
}

.info-item {
  margin-bottom: 8px;
  display: flex;
}

.info-label {
  font-weight: 500;
  color: #666;
  width: 80px;
}

.info-value {
  color: #333;
}

.free-spaces {
  color: #52c41a;
  font-weight: 500;
}

.parking-lot-actions {
  display: flex;
  justify-content: flex-end;
}

.action-button {
  background-color: #1890ff;
  color: white;
  padding: 8px 16px;
  border-radius: 6px;
  text-decoration: none;
  font-weight: 500;
  transition: background-color 0.3s;
}

.action-button:hover {
  background-color: #40a9ff;
}
</style>
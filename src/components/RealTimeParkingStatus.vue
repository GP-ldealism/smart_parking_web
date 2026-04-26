<template>
  <div class="real-time-parking-status">
    <div class="status-header">
      <h3>实时停车状态</h3>
      <div class="connection-status">
        <span :class="['status-indicator', connectionStatusClass]"></span>
        <span>{{ connectionStatus }}</span>
      </div>
    </div>

    <div class="status-content">
      <!-- 停车场实时更新 -->
      <div class="parking-lots-status">
        <h4>停车场实时状态</h4>
        <div v-if="parkingLots.length === 0" class="no-data">
          暂无停车场数据
        </div>
        <div v-else class="parking-lots-grid">
          <div 
            v-for="lot in parkingLots" 
            :key="lot.id"
            class="parking-lot-card"
            :class="{ 'high-occupancy': lot.occupancyRate > 80 }"
          >
            <div class="lot-name">{{ lot.name }}</div>
            <div class="lot-info">
              <span class="free-spaces">{{ lot.freeSpace }}/{{ lot.totalSpace }}</span>
              <span class="occupancy-rate">{{ lot.occupancyRate }}%</span>
            </div>
            <div class="last-update">
              {{ formatTime(lot.lastUpdate) }}
            </div>
          </div>
        </div>
      </div>

      <!-- 推荐更新 -->
      <div class="recommendations-status">
        <h4>推荐更新</h4>
        <div v-if="recommendations.length === 0" class="no-data">
          暂无推荐数据
        </div>
        <div v-else class="recommendations-list">
          <div 
            v-for="rec in recommendations" 
            :key="rec.parkingLotId"
            class="recommendation-item"
          >
            <div class="rec-name">{{ rec.parkingLotName }}</div>
            <div class="rec-score">评分: {{ rec.score }}</div>
            <div class="rec-tip">{{ rec.tip }}</div>
          </div>
        </div>
      </div>

      <!-- 预测更新 -->
      <div class="predictions-status">
        <h4>预测更新</h4>
        <div v-if="predictions.length === 0" class="no-data">
          暂无预测数据
        </div>
        <div v-else class="predictions-list">
          <div 
            v-for="pred in predictions.slice(0, 5)" 
            :key="pred.predictTime"
            class="prediction-item"
          >
            <div class="pred-time">{{ formatTime(pred.predictTime) }}</div>
            <div class="pred-rate">占用率: {{ pred.predictedOccupancyRate }}%</div>
            <div class="pred-confidence">置信度: {{ (pred.confidence * 100).toFixed(1) }}%</div>
          </div>
        </div>
      </div>

      <!-- 系统通知 -->
      <div class="notifications-status">
        <h4>系统通知</h4>
        <div v-if="notifications.length === 0" class="no-data">
          暂无通知
        </div>
        <div v-else class="notifications-list">
          <div 
            v-for="notification in notifications.slice(0, 3)" 
            :key="notification.timestamp"
            class="notification-item"
          >
            <div class="notification-content">{{ notification.content }}</div>
            <div class="notification-time">{{ formatTime(notification.timestamp) }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 连接控制 -->
    <div class="connection-controls">
      <button 
        @click="toggleConnection"
        :class="['control-btn', isConnected ? 'disconnect' : 'connect']"
      >
        {{ isConnected ? '断开连接' : '重新连接' }}
      </button>
      <button @click="sendHeartbeat" class="control-btn heartbeat">
        发送心跳
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useParkingWebSocket } from '@/composables/useWebSocket'

// 响应式数据
const parkingLots = ref<any[]>([])
const recommendations = ref<any[]>([])
const predictions = ref<any[]>([])
const notifications = ref<any[]>([])

// 使用WebSocket
const {
  isConnected,
  connectionError,
  onParkingLotUpdate,
  onRecommendationUpdate,
  onPredictionUpdate,
  onSystemNotification,
  sendHeartbeat,
  connect,
  disconnect
} = useParkingWebSocket()

// 计算属性
const connectionStatus = computed(() => {
  if (isConnected.value) return '已连接'
  if (connectionError.value) return '连接错误'
  return '未连接'
})

const connectionStatusClass = computed(() => {
  if (isConnected.value) return 'connected'
  if (connectionError.value) return 'error'
  return 'disconnected'
})

// 方法
const toggleConnection = () => {
  if (isConnected.value) {
    disconnect()
  } else {
    connect()
  }
}

const formatTime = (timestamp: number | string) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString()
}

// 初始化WebSocket监听器
onMounted(() => {
  // 监听停车场更新
  onParkingLotUpdate((data) => {
    console.log('收到停车场更新:', data)
    if (Array.isArray(data)) {
      parkingLots.value = data
    } else if (data.id) {
      // 单个停车场更新
      const index = parkingLots.value.findIndex(lot => lot.id === data.id)
      if (index > -1) {
        parkingLots.value[index] = { ...parkingLots.value[index], ...data }
      } else {
        parkingLots.value.push(data)
      }
    }
  })

  // 监听推荐更新
  onRecommendationUpdate((data) => {
    console.log('收到推荐更新:', data)
    if (Array.isArray(data)) {
      recommendations.value = data
    } else {
      recommendations.value = [data]
    }
  })

  // 监听预测更新
  onPredictionUpdate((data) => {
    console.log('收到预测更新:', data)
    if (Array.isArray(data)) {
      predictions.value = data
    } else {
      predictions.value = [data]
    }
  })

  // 监听系统通知
  onSystemNotification((data) => {
    console.log('收到系统通知:', data)
    const notification = {
      content: data,
      timestamp: Date.now()
    }
    notifications.value.unshift(notification)
    
    // 只保留最近10条通知
    if (notifications.value.length > 10) {
      notifications.value = notifications.value.slice(0, 10)
    }
  })
})
</script>

<style scoped>
.real-time-parking-status {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  background: white;
}

.status-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.connection-status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-indicator.connected {
  background-color: #4caf50;
}

.status-indicator.disconnected {
  background-color: #9e9e9e;
}

.status-indicator.error {
  background-color: #f44336;
}

.status-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.parking-lots-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 8px;
}

.parking-lot-card {
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  padding: 8px;
}

.parking-lot-card.high-occupancy {
  border-color: #ff9800;
  background-color: #fff3e0;
}

.lot-name {
  font-weight: bold;
  margin-bottom: 4px;
}

.lot-info {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}

.last-update {
  font-size: 12px;
  color: #666;
  margin-top: 4px;
}

.recommendations-list,
.predictions-list,
.notifications-list {
  max-height: 200px;
  overflow-y: auto;
}

.recommendation-item,
.prediction-item,
.notification-item {
  border-bottom: 1px solid #f0f0f0;
  padding: 8px 0;
}

.notification-item:last-child {
  border-bottom: none;
}

.notification-content {
  margin-bottom: 4px;
}

.notification-time {
  font-size: 12px;
  color: #666;
}

.no-data {
  color: #666;
  font-style: italic;
  text-align: center;
  padding: 16px;
}

.connection-controls {
  display: flex;
  gap: 8px;
}

.control-btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.control-btn.connect {
  background-color: #4caf50;
  color: white;
}

.control-btn.disconnect {
  background-color: #f44336;
  color: white;
}

.control-btn.heartbeat {
  background-color: #2196f3;
  color: white;
}

.control-btn:hover {
  opacity: 0.8;
}
</style>

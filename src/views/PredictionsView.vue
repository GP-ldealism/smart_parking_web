<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useParkingStore } from '../stores/parking'
import * as predictionApi from '../api/prediction'

const parkingStore = useParkingStore()
const selectedParkingLot = ref(null)
const predictions = ref([])
const bestTime = ref(null)
const isLoading = ref(false)
const errorMessage = ref('')

onMounted(async () => {
  await parkingStore.fetchParkingLots()
})

const handleParkingLotChange = async (parkingLotId) => {
  selectedParkingLot.value = parkingLotId
  await fetchPredictions(parkingLotId)
}

const fetchPredictions = async (parkingLotId) => {
  isLoading.value = true
  errorMessage.value = ''
  
  try {
    // 获取预测概览
    const overviewResponse = await predictionApi.getPredictionOverview(parkingLotId)
    if (overviewResponse.code === 0) {
      predictions.value = overviewResponse.data
    }
    
    // 获取最佳停车时间
    const bestTimeResponse = await predictionApi.getBestTime(parkingLotId)
    if (bestTimeResponse.code === 0) {
      bestTime.value = bestTimeResponse.data
    }
  } catch (error: any) {
    console.error('获取预测数据失败:', error)
    errorMessage.value = '网络错误，请稍后重试'
  } finally {
    isLoading.value = false
  }
}

const getOccupancyColor = (rate) => {
  if (rate < 30) return '#52c41a' // 绿色
  if (rate < 70) return '#faad14' // 黄色
  return '#ff4d4f' // 红色
}

const formatTime = (time) => {
  const date = new Date(time)
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

const formatDate = (time) => {
  const date = new Date(time)
  return date.toLocaleDateString('zh-CN')
}

const getBestTimeText = () => {
  if (!bestTime.value) return ''
  
  const startTime = new Date(bestTime.value.startTime)
  const endTime = new Date(bestTime.value.endTime)
  
  return `${formatDate(startTime)} ${formatTime(startTime)} - ${formatTime(endTime)}`
}
</script>

<template>
  <div class="predictions">
    <div class="page-header">
      <h1>预测分析</h1>
      <div class="parking-lot-selector">
        <select 
          v-model="selectedParkingLot" 
          @change="handleParkingLotChange(selectedParkingLot)"
          class="parking-lot-select"
        >
          <option value="">选择停车场</option>
          <option 
            v-for="lot in parkingStore.parkingLots" 
            :key="lot.id" 
            :value="lot.id"
          >
            {{ lot.name }}
          </option>
        </select>
      </div>
    </div>
    
    <div v-if="isLoading" class="loading-state">
      <div class="loading-icon">📈</div>
      <p>正在加载预测数据...</p>
    </div>
    
    <div v-else-if="errorMessage" class="error-state">
      <div class="error-icon">❌</div>
      <p>{{ errorMessage }}</p>
      <button 
        v-if="selectedParkingLot"
        class="retry-button" 
        @click="fetchPredictions(selectedParkingLot)"
      >
        重新加载
      </button>
    </div>
    
    <div v-else-if="!selectedParkingLot" class="empty-state">
      <div class="empty-icon">📊</div>
      <h3>请选择停车场</h3>
      <p>选择一个停车场查看预测分析</p>
    </div>
    
    <div v-else-if="predictions.length === 0" class="empty-state">
      <div class="empty-icon">📉</div>
      <h3>暂无预测数据</h3>
      <p>该停车场暂无预测数据</p>
    </div>
    
    <div v-else class="predictions-content">
      <!-- 最佳停车时间 -->
      <div v-if="bestTime" class="best-time-card">
        <div class="best-time-header">
          <div class="best-time-icon">⭐</div>
          <h3>最佳停车时间</h3>
        </div>
        <div class="best-time-info">
          <div class="best-time-text">{{ getBestTimeText() }}</div>
          <div class="best-time-desc">
            预计占用率：{{ bestTime.occupancyRate.toFixed(1) }}%
          </div>
        </div>
      </div>
      
      <!-- 24小时预测图表 -->
      <div class="prediction-chart">
        <h3>未来24小时车位占用率预测</h3>
        <div class="chart-container">
          <div 
            v-for="(prediction, index) in predictions" 
            :key="index"
            class="chart-bar"
            :style="{ 
              height: `${prediction.occupancyRate}%`,
              backgroundColor: getOccupancyColor(prediction.occupancyRate)
            }"
          >
            <div class="bar-label">{{ formatTime(prediction.predictTime) }}</div>
            <div class="bar-value">{{ prediction.occupancyRate.toFixed(1) }}%</div>
          </div>
        </div>
      </div>
      
      <!-- 预测数据表格 -->
      <div class="prediction-table">
        <h3>详细预测数据</h3>
        <table>
          <thead>
            <tr>
              <th>时间</th>
              <th>日期</th>
              <th>占用率</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr 
              v-for="(prediction, index) in predictions" 
              :key="index"
              :class="{ 
                'low-occupancy': prediction.occupancyRate < 30,
                'medium-occupancy': prediction.occupancyRate >= 30 && prediction.occupancyRate < 70,
                'high-occupancy': prediction.occupancyRate >= 70
              }"
            >
              <td>{{ formatTime(prediction.predictTime) }}</td>
              <td>{{ formatDate(prediction.predictTime) }}</td>
              <td>
                <span 
                  class="occupancy-value"
                  :style="{ color: getOccupancyColor(prediction.occupancyRate) }"
                >
                  {{ prediction.occupancyRate.toFixed(1) }}%
                </span>
              </td>
              <td>
                <span 
                  class="status-badge"
                  :style="{ backgroundColor: getOccupancyColor(prediction.occupancyRate) }"
                >
                  {{ prediction.occupancyRate < 30 ? '空闲' : 
                     prediction.occupancyRate < 70 ? '一般' : '紧张' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.predictions {
  max-width: 1200px;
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

.parking-lot-select {
  padding: 10px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 14px;
  background-color: white;
  min-width: 200px;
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

.predictions-content {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.best-time-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.best-time-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.best-time-icon {
  font-size: 24px;
}

.best-time-header h3 {
  margin: 0;
  font-size: 18px;
}

.best-time-info {
  flex: 1;
}

.best-time-text {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 8px;
}

.best-time-desc {
  font-size: 14px;
  opacity: 0.9;
}

.prediction-chart,
.prediction-table {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.prediction-chart h3,
.prediction-table h3 {
  margin: 0 0 20px 0;
  color: #333;
}

.chart-container {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 300px;
  padding: 20px 0;
}

.chart-bar {
  width: 30px;
  border-radius: 4px 4px 0 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding-top: 8px;
  transition: all 0.3s;
}

.chart-bar:hover {
  transform: scale(1.1);
}

.bar-label {
  font-size: 12px;
  color: #666;
  margin-top: 8px;
}

.bar-value {
  font-size: 12px;
  font-weight: bold;
  color: white;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.prediction-table table {
  width: 100%;
  border-collapse: collapse;
}

.prediction-table th,
.prediction-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
}

.prediction-table th {
  background-color: #f5f7fa;
  font-weight: 600;
  color: #333;
}

.low-occupancy {
  background-color: #f6ffed;
}

.medium-occupancy {
  background-color: #fffbe6;
}

.high-occupancy {
  background-color: #fff1f0;
}

.occupancy-value {
  font-weight: bold;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  color: white;
  font-size: 12px;
  font-weight: 500;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .best-time-card {
    flex-direction: column;
    text-align: center;
  }
  
  .chart-container {
    overflow-x: auto;
    padding: 20px;
  }
  
  .chart-bar {
    min-width: 40px;
  }
  
  .prediction-table {
    overflow-x: auto;
  }
  
  .prediction-table table {
    min-width: 600px;
  }
}
</style>
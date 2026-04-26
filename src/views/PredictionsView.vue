<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useParkingStore } from '../stores/parking'
import * as predictionApi from '../api/prediction'

const parkingStore = useParkingStore()
const selectedParkingLot = ref<number | null>(null)
const predictions = ref([])
const bestTimes = ref([])
const ensemblePrediction = ref(null)
const predictionSummary = ref([])
const isLoading = ref(false)
const errorMessage = ref('')

onMounted(async () => {
  await parkingStore.fetchParkingLots()
})

const handleParkingLotChange = async (parkingLotId: number) => {
  selectedParkingLot.value = parkingLotId
  await fetchPredictions(parkingLotId)
}

const fetchPredictions = async (parkingLotId: number) => {
  isLoading.value = true
  errorMessage.value = ''
  
  try {
    // 获取24小时预测
    const overviewResponse = await predictionApi.getPredictionOverview(parkingLotId)
    if (overviewResponse.code === 20000) {
      predictions.value = overviewResponse.data || []
    }
    
    // 获取最佳停车时间
    const bestTimeResponse = await predictionApi.getBestTime(parkingLotId)
    if (bestTimeResponse.code === 20000) {
      bestTimes.value = bestTimeResponse.data || []
    }
    
    // 获取集成预测
    const ensembleResponse = await predictionApi.getEnsemblePrediction(parkingLotId, 24)
    if (ensembleResponse.code === 20000) {
      ensemblePrediction.value = ensembleResponse.data
    }
    
    // 获取预测摘要
    const summaryResponse = await predictionApi.getPredictionSummary(parkingLotId)
    if (summaryResponse.code === 20000) {
      predictionSummary.value = summaryResponse.data || []
    }
  } catch (error: any) {
    console.error('获取预测数据失败:', error)
    errorMessage.value = '网络错误，请稍后重试'
  } finally {
    isLoading.value = false
  }
}

const getOccupancyColor = (rate: number) => {
  if (rate < 30) return '#4CAF50' // 绿色
  if (rate < 70) return '#FF9800' // 黄色
  return '#F44336' // 红色
}

const formatTime = (time: string) => {
  const date = new Date(time)
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

const formatDate = (time: string) => {
  const date = new Date(time)
  return date.toLocaleDateString('zh-CN')
}

const formatDateTime = (time: string) => {
  const date = new Date(time)
  return date.toLocaleString('zh-CN')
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
      <div class="loading-icon"></div>
      <p>正在加载预测数据...</p>
    </div>

    <div v-else-if="errorMessage" class="error-state">
      <div class="error-icon"></div>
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
      <div class="empty-icon"></div>
      <h3>请选择停车场</h3>
      <p>选择一个停车场查看预测分析</p>
    </div>

    <div v-else-if="predictions.length === 0" class="empty-state">
      <div class="empty-icon"></div>
      <h3>暂无预测数据</h3>
      <p>该停车场暂无预测数据</p>
    </div>

    <div v-else class="predictions-content">
      <!-- 最佳停车时间 -->
      <div v-if="bestTimes.length > 0" class="best-time-card">
        <div class="best-time-header">
          <div class="best-time-icon"></div>
          <h3>最佳停车时间推荐</h3>
        </div>
        <div class="best-time-list">
          <div 
            v-for="(bestTime, index) in bestTimes" 
            :key="index"
            class="best-time-item"
          >
            <div class="best-time-text">{{ formatDateTime(bestTime.predictTime) }}</div>
            <div class="best-time-desc">
              预计占用率：{{ bestTime.occupancyRate.toFixed(1) }}%
            </div>
          </div>
        </div>
      </div>
      
      <!-- 预测摘要 -->
      <div v-if="predictionSummary.length > 0" class="summary-card">
        <h3>预测摘要</h3>
        <div class="summary-grid">
          <div 
            v-for="(item, index) in predictionSummary" 
            :key="index"
            class="summary-item"
          >
            <div class="summary-label">{{ item.label || '指标' }}</div>
            <div class="summary-value">{{ item.value || '-' }}</div>
          </div>
        </div>
      </div>
      
      <!-- 24小时预测图表 -->
      <div class="prediction-chart">
        <h3>未来24小时车位占用率预测</h3>
        <div class="chart-container">
          <div 
            v-for="(prediction, index) in predictions" 
            :key="prediction.id || index"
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
              :key="prediction.id || index"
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
  background: linear-gradient(135deg, #00C8CF 0%, #009A9F 100%);
  color: white;
  padding: 24px;
  border-radius: 12px;
  margin-bottom: 30px;
}

.best-time-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.best-time-icon {
  font-size: 24px;
}

.best-time-header h3 {
  margin: 0;
  font-size: 18px;
}

.best-time-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.best-time-item {
  background: rgba(255, 255, 255, 0.1);
  padding: 12px 16px;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.best-time-text {
  font-size: 16px;
  font-weight: 500;
}

.best-time-desc {
  font-size: 14px;
  opacity: 0.9;
}

.summary-card {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin-bottom: 30px;
}

.summary-card h3 {
  margin: 0 0 20px 0;
  color: #333;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.summary-item {
  background: #f5f7fa;
  padding: 16px;
  border-radius: 8px;
  text-align: center;
}

.summary-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.summary-value {
  font-size: 20px;
  font-weight: bold;
  color: #333;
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
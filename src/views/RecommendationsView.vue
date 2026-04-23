<script setup lang="ts">
import { ref, onMounted } from 'vue'
import * as recommendationApi from '../api/recommendation'

const userLocation = ref({
  longitude: 116.407413, // 默认北京天安门位置
  latitude: 39.904211
})

const recommendations = ref([])
const isLoading = ref(false)
const errorMessage = ref('')

onMounted(() => {
  getCurrentLocation();
})

const getCurrentLocation = () => {
  // 模拟获取用户位置
  // 实际项目中应该使用浏览器的地理定位API
  setTimeout(() => {
    fetchRecommendations();
  }, 500)
}

const fetchRecommendations = async () => {
  isLoading.value = true
  errorMessage.value = ''
  
  try {
    console.log("longitude: ", userLocation.value.longitude);
    console.log("latitude: ", userLocation.value.latitude);
    const response = await recommendationApi.getRecommendations({
      longitude: userLocation.value.longitude,
      latitude: userLocation.value.latitude
    })

    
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

const getRecommendationReason = (recommendation: any) => {
  const reasons = []
  
  if (recommendation.distance <= 500) {
    reasons.push('距离最近')
  } else if (recommendation.distance <= 1000) {
    reasons.push('距离较近')
  }
  
  if (recommendation.price <= 8) {
    reasons.push('价格实惠')
  }
  
  if (recommendation.freeSpaceRate >= 0.5) {
    reasons.push('空闲车位充足')
  } else if (recommendation.freeSpaceRate >= 0.3) {
    reasons.push('空闲车位较多')
  }
  
  return reasons.join(' · ')
}

const formatDistance = (distance: number) => {
  if (distance < 1000) {
    return distance + '米'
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
  if (rate > 0.5) return '#52c41a'
  if (rate > 0.2) return '#faad14'
  return '#ff4d4f'
}
</script>

<template>
  <div class="recommendations">
    <div class="page-header">
      <h1>智能推荐</h1>
      <div class="location-info">
        <span class="location-icon">📍</span>
        <span>当前位置：北京市中心</span>
      </div>
    </div>
    
    <div v-if="isLoading" class="loading-state">
      <div class="loading-icon">🔍</div>
      <p>正在为您寻找最佳停车场...</p>
    </div>
    
    <div v-else-if="errorMessage" class="error-state">
      <div class="error-icon">❌</div>
      <p>{{ errorMessage }}</p>
      <button class="retry-button" @click="fetchRecommendations">
        重新加载
      </button>
    </div>
    
    <div v-else-if="recommendations.length === 0" class="empty-state">
      <div class="empty-icon">🚫</div>
      <h3>暂无推荐结果</h3>
      <p>请检查您的位置信息或稍后再试</p>
    </div>
    
    <div v-else class="recommendations-list">
      <div class="recommendation-card" v-for="(recommendation, index) in recommendations" :key="index">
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
              <span class="reason-text">{{ getRecommendationReason(recommendation) }}</span>
            </div>
          </div>
          
          <div class="recommendation-stats">
            <div class="stat-item">
              <div class="stat-icon">📏</div>
              <div class="stat-content">
                <div class="stat-label">距离</div>
                <div class="stat-value">{{ formatDistance(recommendation.distance) }}</div>
              </div>
            </div>
            
            <div class="stat-item">
              <div class="stat-icon">💰</div>
              <div class="stat-content">
                <div class="stat-label">价格</div>
                <div class="stat-value">{{ formatPrice(recommendation.rate) }}</div>
              </div>
            </div>
            
            <div class="stat-item">
              <div class="stat-icon">🚗</div>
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
          </div>
          
          <div class="recommendation-actions">
            <router-link :to="`/parking-lots/${recommendation.id}`" class="action-button primary">
              查看详情
            </router-link>
            <router-link :to="`/parking-lots/${recommendation.id}`" class="action-button secondary">
              立即预订
            </router-link>
          </div>
        </div>
      </div>
    </div>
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
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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
</style>
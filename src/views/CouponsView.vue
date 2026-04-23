<script setup lang="ts">
import { ref, onMounted } from 'vue'
import * as couponApi from '../api/coupon'
import { useUserStore } from '../stores/user'

const userStore = useUserStore()
const coupons = ref([])
const isLoading = ref(false)
const errorMessage = ref('')
const statusFilter = ref('') // '', 'available', 'used', 'expired'

onMounted(async () => {
  await fetchCoupons()
})

const fetchCoupons = async () => {
  isLoading.value = true
  errorMessage.value = ''
  
  try {
    if (!userStore.user) {
      errorMessage.value = '请先登录'
      return
    }
    
    const response = await couponApi.getUserCoupons(userStore.user.id)
    
    if (response.code === 20000) {
      coupons.value = response.data
    } else {
      errorMessage.value = response.message || '获取优惠券失败'
    }
  } catch (error: any) {
    console.error('获取优惠券失败:', error)
    errorMessage.value = '网络错误，请稍后重试'
  } finally {
    isLoading.value = false
  }
}

const getStatusText = (status: number) => {
  const statusMap = {
    0: '未使用',
    1: '已使用',
    2: '已过期'
  }
  return statusMap[status as keyof typeof statusMap] || '未知'
}

const getStatusColor = (status: number) => {
  const colorMap = {
    0: '#52c41a',
    1: '#999',
    2: '#ff4d4f'
  }
  return colorMap[status as keyof typeof colorMap] || '#999'
}

const getTypeText = (type: number) => {
  const typeMap = {
    0: '满减券',
    1: '折扣券',
    2: '免费时长券'
  }
  return typeMap[type as keyof typeof typeMap] || '其他'
}

const formatAmount = (amount: number) => {
  return amount.toFixed(2) + '元'
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('zh-CN')
}

const handleUseCoupon = async (couponId: number) => {
  if (confirm('确定要使用这个优惠券吗？')) {
    try {
      const response = await couponApi.useCoupon(couponId, 0) // 这里需要传递真实的订单ID
      if (response.code === 20000) {
        alert('优惠券使用成功')
        await fetchCoupons()
      } else {
        alert('使用失败: ' + (response.message || '未知错误'))
      }
    } catch (error: any) {
      alert('使用失败: ' + (error.message || '网络错误'))
    }
  }
}
</script>

<template>
  <div class="coupons">
    <div class="page-header">
      <h1>我的优惠券</h1>
      <select v-model="statusFilter" class="status-select" @change="fetchCoupons">
        <option value="">全部</option>
        <option value="available">未使用</option>
        <option value="used">已使用</option>
        <option value="expired">已过期</option>
      </select>
    </div>
    
    <div v-if="isLoading" class="loading-state">
      <div class="loading-icon">🔄</div>
      <p>正在加载优惠券...</p>
    </div>
    
    <div v-else-if="errorMessage" class="error-state">
      <div class="error-icon">❌</div>
      <p>{{ errorMessage }}</p>
      <button class="retry-button" @click="fetchCoupons">重新加载</button>
    </div>
    
    <div v-else-if="coupons.length === 0" class="empty-state">
      <div class="empty-icon">🎫</div>
      <h3>暂无优惠券</h3>
      <p>快去领取优惠券吧</p>
    </div>
    
    <div v-else class="coupons-list">
      <div 
        v-for="coupon in coupons" 
        :key="coupon.id"
        class="coupon-card"
        :class="{ 'coupon-used': coupon.status === 1, 'coupon-expired': coupon.status === 2 }"
      >
        <div class="coupon-header">
          <div class="coupon-type">
            <span class="type-badge">{{ getTypeText(coupon.type) }}</span>
          </div>
          <div class="coupon-status">
            <span 
              class="status-badge"
              :style="{ backgroundColor: getStatusColor(coupon.status) }"
            >
              {{ getStatusText(coupon.status) }}
            </span>
          </div>
        </div>
        
        <div class="coupon-content">
          <div class="coupon-amount">
            <span class="amount-symbol">¥</span>
            <span class="amount-value">{{ coupon.amount }}</span>
          </div>
          <div class="coupon-condition">
            {{ coupon.condition || '无使用条件' }}
          </div>
        </div>
        
        <div class="coupon-info">
          <div class="coupon-time">
            <span class="info-label">有效期：</span>
            <span class="info-value">{{ formatDate(coupon.startTime) }} - {{ formatDate(coupon.endTime) }}</span>
          </div>
          <div class="coupon-code">
            <span class="info-label">优惠码：</span>
            <span class="info-value">{{ coupon.code }}</span>
          </div>
        </div>
        
        <div class="coupon-actions">
          <button 
            v-if="coupon.status === 0"
            class="action-button use-button"
            @click="handleUseCoupon(coupon.id)"
          >
            立即使用
          </button>
          <button 
            v-else
            class="action-button disabled-button"
            disabled
          >
            {{ coupon.status === 1 ? '已使用' : '已过期' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.coupons {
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

.status-select {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 14px;
  background-color: white;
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

.coupons-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.coupon-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 24px;
  border-left: 4px solid #f2ac51;
  transition: all 0.3s;
  position: relative;
}

.coupon-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.coupon-card.coupon-used,
.coupon-card.coupon-expired {
  opacity: 0.6;
}

.coupon-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.type-badge {
  padding: 4px 12px;
  background-color: #fff7e6;
  color: #f2ac51;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  color: white;
  font-size: 12px;
  font-weight: 500;
}

.coupon-content {
  margin-bottom: 20px;
}

.coupon-amount {
  display: flex;
  align-items: baseline;
  margin-bottom: 8px;
}

.amount-symbol {
  font-size: 18px;
  color: #ff4d4f;
  margin-right: 4px;
}

.amount-value {
  font-size: 36px;
  font-weight: bold;
  color: #ff4d4f;
}

.coupon-condition {
  font-size: 14px;
  color: #666;
}

.coupon-info {
  margin-bottom: 20px;
}

.coupon-time,
.coupon-code {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 14px;
}

.info-label {
  color: #999;
}

.info-value {
  color: #666;
}

.coupon-actions {
  display: flex;
  justify-content: center;
}

.action-button {
  padding: 10px 24px;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
  width: 100%;
}

.use-button {
  background-color: #1890ff;
  color: white;
}

.use-button:hover {
  background-color: #40a9ff;
}

.disabled-button {
  background-color: #f5f5f5;
  color: #999;
  cursor: not-allowed;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .coupons-list {
    grid-template-columns: 1fr;
  }
  
  .coupon-card {
    padding: 16px;
  }
  
  .amount-value {
    font-size: 28px;
  }
}
</style>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import * as couponApi from '../api/coupon'
import * as orderApi from '../api/order'
import { useUserStore } from '../stores/user'

const userStore = useUserStore()
const coupons = ref([])
const isLoading = ref(false)
const errorMessage = ref('')
const statusFilter = ref('') // '', 'available', 'used', 'expired'

// 分页相关
const pagination = ref({
  current: 1,
  pageSize: 10,
  total: 0
})

// 订单选择相关
const orderModalVisible = ref(false)
const selectedCouponId = ref<number | null>(null)
const orders = ref([])
const ordersLoading = ref(false)
const selectedOrderId = ref<number | null>(null)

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

    const response = await couponApi.getUserCoupons(
      userStore.user.id,
      pagination.value.current,
      pagination.value.pageSize
    )

    if (response.code === 20000) {
      coupons.value = response.data.records
      pagination.value.total = response.data.total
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

const handlePageChange = (page: number, pageSize: number) => {
  pagination.value.current = page
  pagination.value.pageSize = pageSize
  fetchCoupons()
}

const handleStatusFilterChange = () => {
  pagination.value.current = 1
  fetchCoupons()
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

const getConditionText = (minAmount: number) => {
  if (minAmount === 0 || minAmount === 0.00) {
    return '无使用条件'
  }
  return `满${minAmount.toFixed(2)}元可使用`
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('zh-CN')
}

const handleUseCoupon = async (couponId: number) => {
  selectedCouponId.value = couponId
  selectedOrderId.value = null
  orderModalVisible.value = true
  await fetchOrders()
}

const fetchOrders = async () => {
  if (!userStore.user) return

  ordersLoading.value = true
  try {
    const response = await orderApi.getUserOrders({
      userId: userStore.user.id,
      sortField: 'createTime',
      sortOrder: 'desc'
    })

    if (response.code === 20000) {
      // 只显示待进场的订单（未支付）
      orders.value = response.data.filter((order: any) =>
        order.status === 0 // 0=待进场（未支付）
      )
    }
  } catch (error: any) {
    console.error('获取订单失败:', error)
  } finally {
    ordersLoading.value = false
  }
}

const handleConfirmUseCoupon = async () => {
  if (!selectedOrderId.value) {
    alert('请选择一个订单')
    return
  }

  // 获取订单的停车场ID
  const selectedOrder = orders.value.find(o => o.id === selectedOrderId.value)
  if (!selectedOrder) {
    alert('订单信息错误')
    return
  }

  // 调用支付宝支付接口，传递优惠券ID和停车场ID
  orderModalVisible.value = false
  const payUrl = `http://localhost:9003/smart-parking/api/alipay/web/pay?orderId=${selectedOrderId.value}&parkingLotId=${selectedOrder.parkingLotId}&couponId=${selectedCouponId.value}`

  // 先调用接口检查是否需要支付
  try {
    const response = await fetch(payUrl)
    const html = await response.text()

    // 如果返回的是HTML表单，说明需要支付
    if (html.includes('form') || html.includes('alipay')) {
      window.open(payUrl, '_blank')
    } else {
      // 如果返回的不是HTML，可能是免费订单或其他情况
      await fetchOrders()
      alert('订单已完成（免费）')
    }
  } catch (error) {
    // 如果请求失败，直接打开支付页面
    window.open(payUrl, '_blank')
  }
}

const handleCancelOrderSelect = () => {
  orderModalVisible.value = false
  selectedCouponId.value = null
  selectedOrderId.value = null
}
</script>

<template>
  <div class="coupons">
    <div class="page-header">
      <h1>我的优惠券</h1>
      <select v-model="statusFilter" class="status-select" @change="handleStatusFilterChange">
        <option value="">全部</option>
        <option value="available">未使用</option>
        <option value="used">已使用</option>
        <option value="expired">已过期</option>
      </select>
    </div>
    
    <div v-if="isLoading" class="loading-state">
      <div class="loading-icon"></div>
      <p>正在加载优惠券...</p>
    </div>

    <div v-else-if="errorMessage" class="error-state">
      <div class="error-icon"></div>
      <p>{{ errorMessage }}</p>
      <button class="retry-button" @click="fetchCoupons">重新加载</button>
    </div>

    <div v-else-if="coupons.length === 0" class="empty-state">
      <div class="empty-icon"></div>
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
            <span class="amount-value">{{ coupon.value }}</span>
          </div>
          <div class="coupon-condition">
            {{ getConditionText(coupon.minAmount) }}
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

    <!-- 分页 -->
    <div v-if="coupons.length > 0" class="pagination-container">
      <a-pagination
        v-model:current="pagination.current"
        v-model:pageSize="pagination.pageSize"
        :total="pagination.total"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(total: number) => `共 ${total} 条`"
        @change="handlePageChange"
      />
    </div>

    <!-- 订单选择弹框 -->
    <a-modal
      v-model:open="orderModalVisible"
      title="选择订单"
      @ok="handleConfirmUseCoupon"
      @cancel="handleCancelOrderSelect"
      ok-text="确认使用"
      cancel-text="取消"
    >
      <a-spin :spinning="ordersLoading">
        <div v-if="orders.length === 0 && !ordersLoading" class="empty-orders">
          <p>暂无进行中的订单</p>
        </div>
        <a-radio-group v-else v-model:value="selectedOrderId" class="order-list">
          <div v-for="order in orders" :key="order.id" class="order-item">
            <a-radio :value="order.id">
              <div class="order-info">
                <div class="order-title">订单号: {{ order.id }}</div>
                <div class="order-detail">停车场: {{ order.parkingLotName }}</div>
                <div class="order-detail">车位号: {{ order.spaceNo }}</div>
                <div class="order-detail">金额: ¥{{ order.amount?.toFixed(2) || '0.00' }}</div>
              </div>
            </a-radio>
          </div>
        </a-radio-group>
      </a-spin>
    </a-modal>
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

/* 订单选择弹框样式 */
.empty-orders {
  text-align: center;
  padding: 40px 20px;
  color: #999;
}

.order-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.order-item {
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 12px;
  transition: all 0.3s;
}

.order-item:hover {
  border-color: #1890ff;
  background-color: #f0f7ff;
}

.order-info {
  margin-left: 8px;
}

.order-title {
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;
}

.order-detail {
  font-size: 13px;
  color: #666;
  margin-bottom: 2px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 30px;
  padding: 20px 0;
}
</style>

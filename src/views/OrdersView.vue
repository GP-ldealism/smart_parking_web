<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useOrderStore } from '../stores/order'
import { cancelOrder } from '../api/order'
import { message } from 'ant-design-vue'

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
    0: '#FF9800',
    1: '#4CAF50',
    2: '#F44336'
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

const handleCancelOrder = async (order: any) => {
  const orderId = order.id
  if (!orderId) {
    message.error('订单ID不存在')
    return
  }

  // 检查时间：当前时间与开始时间是否小于等于10分钟
  const startTime = new Date(order.startTime).getTime()
  const currentTime = new Date().getTime()
  const timeDiffMinutes = (currentTime - startTime) / (1000 * 60)

  if (timeDiffMinutes > 10) {
    message.error('已过10分钟，无法取消订单')
    return
  }

  if (await confirm('确定要取消这个订单吗？')) {
    try {
      const response = await cancelOrder(orderId)
      if (response.code === 20000) {
        message.success('订单已取消')
        await orderStore.fetchOrders()
      } else {
        message.error(response.message || '取消失败')
      }
    } catch (error: any) {
      message.error('取消失败: ' + (error.message || '未知错误'))
    }
  }
}

const handleCompleteOrder = async (orderId: number) => {
  try {
    // 调用完成并支付接口，获取支付URL
    const payUrl = await orderStore.completeAndPay(orderId)
    if (payUrl) {
      // 有支付URL，跳转到支付宝支付页面
      window.open(payUrl, '_blank')
    } else {
      // 无支付URL（免费订单），直接刷新订单列表
      await orderStore.fetchOrders()
      alert('订单已完成（免费）')
    }
  } catch (error: any) {
    alert('操作失败: ' + (error.message || '未知错误'))
  }
}

// 表格排序变更处理
const handleTableChange = (pagination: any, filters: any, sorter: any) => {
  const sortField = sorter.field
  const sortOrder = sorter.order

  // 如果没有排序，清空排序参数
  if (!sortField || !sortOrder) {
    orderStore.fetchOrders()
    return
  }

  // Ant Design Vue 的 sortOrder: 'ascend' | 'descend'
  orderStore.fetchOrders(sortField, sortOrder)
}

const columns = [
  {
    title: '订单编号',
    dataIndex: 'orderNo',
    key: 'orderNo',
    sorter: true
  },
  {
    title: '停车场',
    dataIndex: 'parkingLotId',
    key: 'parkingLotId',
    sorter: true
  },
  {
    title: '车牌',
    dataIndex: 'plateNumber',
    key: 'plateNumber',
    sorter: true
  },
  {
    title: '车位',
    dataIndex: 'spaceNo',
    key: 'spaceNo',
    sorter: true
  },
  {
    title: '订单类型',
    dataIndex: 'type',
    key: 'type',
    sorter: true
  },
  {
    title: '开始时间',
    dataIndex: 'startTime',
    key: 'startTime',
    sorter: true
  },
  {
    title: '结束时间',
    dataIndex: 'endTime',
    key: 'endTime',
    sorter: true
  },
  {
    title: '时长(分钟)',
    dataIndex: 'durationMinutes',
    key: 'durationMinutes',
    sorter: false
  },
  {
    title: '原金额',
    dataIndex: 'amount',
    key: 'amount',
    sorter: true
  },
  {
    title: '实付金额',
    dataIndex: 'actualAmount',
    key: 'actualAmount',
    sorter: true
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    sorter: true
  },
  {
    title: '操作',
    key: 'action',
    sorter: false
  }
]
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
    
    <a-table
      :columns="columns"
      :data-source="filteredOrders"
      :loading="orderStore.isLoading"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'type'">
          {{ getOrderTypeText(record.type) }}
        </template>
        <template v-else-if="column.key === 'startTime'">
          {{ formatDateTime(record.startTime) }}
        </template>
        <template v-else-if="column.key === 'endTime'">
          {{ record.endTime ? formatDateTime(record.endTime) : '-' }}
        </template>
        <template v-else-if="column.key === 'durationMinutes'">
          {{ record.durationMinutes || '-' }}
        </template>
        <template v-else-if="column.key === 'amount'">
          {{ formatAmount(record.amount) }}
        </template>
        <template v-else-if="column.key === 'actualAmount'">
          {{ formatAmount(record.actualAmount) }}
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="getStatusColor(record.status)">
            {{ getStatusText(record.status) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <span>
            <a-button
              v-if="record.status === 0"
              type="link"
              danger
              @click="handleCancelOrder(record)"
            >
              取消
            </a-button>
            <a-divider type="vertical" v-if="record.status === 0" />
            <a-button
              v-if="record.status === 0"
              type="link"
              @click="handleCompleteOrder(record.id)"
            >
              完成
            </a-button>
          </span>
        </template>
      </template>
    </a-table>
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
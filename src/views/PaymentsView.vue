<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getPaymentPage, getPaymentStats, getPaymentById, type PaymentRecord, type PageResult, type PaymentStats } from '../api/admin/adminPayment'
import { Modal, message } from 'ant-design-vue'

const payments = ref<PaymentRecord[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchStatus = ref<number | undefined>(undefined)
const searchMethod = ref<number | undefined>(undefined)
const loading = ref(false)

const stats = ref<PaymentStats | null>(null)
const detailVisible = ref(false)
const currentPayment = ref<PaymentRecord | null>(null)

onMounted(() => {
  fetchPayments()
  fetchStats()
})

const fetchPayments = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.value.current,
      size: pagination.value.size,
      paymentStatus: searchStatus.value,
      paymentMethod: searchMethod.value
    }
    const response = await getPaymentPage(params)
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      payments.value = result.records || []
      pagination.value.total = result.total || 0
      pagination.value.current = result.current || pagination.value.current
    }
  } catch (error: any) {
    message.error('获取支付记录列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const fetchStats = async () => {
  try {
    const response = await getPaymentStats()
    if (response.code === 20000) {
      stats.value = response.data as unknown as PaymentStats
    }
  } catch (error: any) {
    console.error('获取支付统计失败:', error)
  }
}

const handleSearch = () => {
  pagination.value.current = 1
  fetchPayments()
}

const handleReset = () => {
  searchStatus.value = undefined
  searchMethod.value = undefined
  pagination.value.current = 1
  fetchPayments()
}

const handleTableChange = (page: number, pageSize: number) => {
  pagination.value.current = page
  pagination.value.size = pageSize
  fetchPayments()
}

const handleViewDetail = async (item: PaymentRecord) => {
  try {
    const response = await getPaymentById(item.id!)
    if (response.code === 20000) {
      currentPayment.value = response.data as unknown as PaymentRecord
      detailVisible.value = true
    }
  } catch (error: any) {
    message.error('获取支付记录详情失败: ' + (error.message || '未知错误'))
  }
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}

const formatAmount = (amount: number | undefined) => {
  return amount ? '¥' + amount.toFixed(2) : '-'
}

const getStatusText = (status: number | undefined) => {
  switch (status) {
    case 0: return '待支付'
    case 1: return '成功'
    case 2: return '失败'
    default: return '-'
  }
}

const getStatusColor = (status: number | undefined) => {
  switch (status) {
    case 0: return '#FF9800'
    case 1: return '#4CAF50'
    case 2: return '#F44336'
    default: return '#999'
  }
}

const getMethodText = (method: number | undefined) => {
  switch (method) {
    case 0: return '微信'
    case 1: return '支付宝'
    case 2: return '余额'
    default: return '-'
  }
}

const getStatusTagColor = (status: number | undefined) => {
  switch (status) {
    case 0: return 'orange'
    case 1: return 'green'
    case 2: return 'red'
    default: return 'default'
  }
}

const columns = [
  // { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '订单号', dataIndex: 'orderNo', key: 'orderNo' },
  { title: '支付流水号', dataIndex: 'paymentNo', key: 'paymentNo' },
  { title: '支付金额', dataIndex: 'amount', key: 'amount' },
  { title: '支付方式', dataIndex: 'paymentMethod', key: 'paymentMethod', customRender: ({ text }) => getMethodText(text) },
  { title: '支付状态', dataIndex: 'paymentStatus', key: 'paymentStatus' },
  { title: '第三方交易号', dataIndex: 'transactionId', key: 'transactionId' },
  { title: '支付时间', dataIndex: 'paymentTime', key: 'paymentTime', customRender: ({ text }) => formatDate(text) },
  { title: '操作', key: 'action', width: 100 }
]
</script>

<template>
  <div class="admin-payments">
    <div class="page-header">
      <h1>支付管理</h1>
    </div>

    <div class="stats-panel" v-if="stats">
      <div class="stat-card">
        <div class="stat-value">{{ stats.totalCount }}</div>
        <div class="stat-label">总支付数</div>
      </div>
      <div class="stat-card success">
        <div class="stat-value">{{ stats.successCount }}</div>
        <div class="stat-label">成功</div>
      </div>
      <div class="stat-card pending">
        <div class="stat-value">{{ stats.pendingCount }}</div>
        <div class="stat-label">待支付</div>
      </div>
      <div class="stat-card failed">
        <div class="stat-value">{{ stats.failedCount }}</div>
        <div class="stat-label">失败</div>
      </div>
    </div>

    <div class="search-panel">
      <a-form layout="inline">
        <a-form-item label="支付状态">
          <a-select v-model:value="searchStatus" style="width: 120px" @change="handleSearch">
            <a-select-option :value="undefined">全部</a-select-option>
            <a-select-option :value="0">待支付</a-select-option>
            <a-select-option :value="1">成功</a-select-option>
            <a-select-option :value="2">失败</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="支付方式">
          <a-select v-model:value="searchMethod" style="width: 120px" @change="handleSearch">
            <a-select-option :value="undefined">全部</a-select-option>
            <a-select-option :value="0">微信</a-select-option>
            <a-select-option :value="1">支付宝</a-select-option>
            <a-select-option :value="2">余额</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
            <a-button @click="handleReset">重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </div>

    <div class="payments-table">
      <a-table
        :columns="columns"
        :data-source="payments"
        :loading="loading"
        :pagination="false"
        row-key="id"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'orderNo'">
            <span class="payment-no">{{ record.orderNo || '-' }}</span>
          </template>
          <template v-else-if="column.key === 'paymentNo'">
            <span class="payment-no">{{ record.paymentNo || '-' }}</span>
          </template>
          <template v-else-if="column.key === 'amount'">
            <span class="amount">{{ formatAmount(record.amount) }}</span>
          </template>
          <template v-else-if="column.key === 'paymentStatus'">
            <a-tag :color="getStatusTagColor(record.paymentStatus)">
              {{ getStatusText(record.paymentStatus) }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'transactionId'">
            <span :title="record.transactionId">
              {{ record.transactionId && record.transactionId.length > 15 ? record.transactionId.substring(0, 15) + '...' : record.transactionId || '-' }}
            </span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" @click="handleViewDetail(record)">详情</a-button>
          </template>
        </template>
      </a-table>
    </div>

    <div class="pagination" v-if="pagination.total > 0">
      <a-pagination
        v-model:current="pagination.current"
        v-model:page-size="pagination.size"
        :total="pagination.total"
        :show-size-changer="false"
        @change="handleTableChange"
      />
    </div>

    <Modal
      v-model:open="detailVisible"
      title="支付详情"
      :footer="null"
      ok-text="确认"
      cancel-text="关闭"
    >
      <div class="detail-content" v-if="currentPayment">
        <div class="detail-item">
          <label>支付ID</label>
          <span>{{ currentPayment.id }}</span>
        </div>
        <div class="detail-item">
          <label>订单号</label>
          <span>{{ currentPayment.orderNo || '-' }}</span>
        </div>
        <div class="detail-item">
          <label>支付流水号</label>
          <span class="payment-no">{{ currentPayment.paymentNo || '-' }}</span>
        </div>
        <div class="detail-item">
          <label>支付金额</label>
          <span class="amount">{{ formatAmount(currentPayment.amount) }}</span>
        </div>
        <div class="detail-item">
          <label>支付方式</label>
          <span>{{ getMethodText(currentPayment.paymentMethod) }}</span>
        </div>
        <div class="detail-item">
          <label>支付状态</label>
          <span
            class="status-badge"
            :style="{ backgroundColor: getStatusColor(currentPayment.paymentStatus) }"
          >
            {{ getStatusText(currentPayment.paymentStatus) }}
          </span>
        </div>
        <div class="detail-item">
          <label>第三方交易号</label>
          <span>{{ currentPayment.transactionId || '-' }}</span>
        </div>
        <div class="detail-item">
          <label>支付完成时间</label>
          <span>{{ currentPayment.paymentTime ? formatDate(currentPayment.paymentTime) : '-' }}</span>
        </div>
        <div class="detail-item">
          <label>创建时间</label>
          <span>{{ formatDate(currentPayment.createTime as unknown as string) }}</span>
        </div>
        <div class="detail-item">
          <label>创建人ID</label>
          <span>{{ currentPayment.createBy || '-' }}</span>
        </div>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.admin-payments {
  max-width: 1600px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 30px;
}

.page-header h1 {
  margin: 0;
  color: #333;
}

.stats-panel {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}

.stat-card {
  background: white;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  text-align: center;
}

.stat-card .stat-value {
  font-size: 32px;
  font-weight: 600;
  color: #333;
}

.stat-card .stat-label {
  margin-top: 8px;
  color: #666;
}

.stat-card.success .stat-value {
  color: #4CAF50;
}

.stat-card.pending .stat-value {
  color: #FF9800;
}

.stat-card.failed .stat-value {
  color: #F44336;
}

.search-panel {
  background: white;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.payments-table {
  background: white;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.payment-no {
  font-family: monospace;
  font-size: 12px;
}

.amount {
  font-weight: 600;
  color: #4CAF50;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding: 16px;
  background: white;
  border-radius: 8px;
}

.detail-content {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.detail-item {
  width: calc(50% - 10px);
}

.detail-item label {
  display: block;
  margin-bottom: 8px;
  color: #666;
  font-weight: 500;
}

.detail-item span {
  color: #333;
}

@media (max-width: 768px) {
  .stats-panel {
    grid-template-columns: repeat(2, 1fr);
  }

  .search-row {
    flex-direction: column;
  }

  .detail-item {
    width: 100%;
  }
}
</style>
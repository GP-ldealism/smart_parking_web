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

const handleTableChange = (pag: { current: number; pageSize: number }) => {
  pagination.value.current = pag.current
  pagination.value.size = pag.pageSize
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
    case 0: return '#faad14'
    case 1: return '#52c41a'
    case 2: return '#ff4d4f'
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
      <div class="search-row">
        <div class="search-item">
          <label>支付状态</label>
          <select v-model="searchStatus" @change="handleSearch">
            <option :value="undefined">全部</option>
            <option :value="0">待支付</option>
            <option :value="1">成功</option>
            <option :value="2">失败</option>
          </select>
        </div>
        <div class="search-item">
          <label>支付方式</label>
          <select v-model="searchMethod" @change="handleSearch">
            <option :value="undefined">全部</option>
            <option :value="0">微信</option>
            <option :value="1">支付宝</option>
            <option :value="2">余额</option>
          </select>
        </div>
      </div>
      <div class="search-actions">
        <button class="search-button" @click="handleSearch">搜索</button>
        <button class="reset-button" @click="handleReset">重置</button>
      </div>
    </div>

    <div class="payments-table">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>支付流水号</th>
            <th>订单ID</th>
            <th>支付金额</th>
            <th>支付方式</th>
            <th>支付状态</th>
            <th>第三方交易号</th>
            <th>支付时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="payments.length === 0">
            <td colspan="9" class="no-data">暂无支付记录</td>
          </tr>
          <tr v-for="item in payments" :key="item.id">
            <td>{{ item.id }}</td>
            <td>
              <span class="payment-no">{{ item.paymentNo || '-' }}</span>
            </td>
            <td>{{ item.orderId || '-' }}</td>
            <td class="amount">{{ formatAmount(item.amount) }}</td>
            <td>{{ getMethodText(item.paymentMethod) }}</td>
            <td>
              <span
                class="status-badge"
                :style="{ backgroundColor: getStatusColor(item.paymentStatus) }"
              >
                {{ getStatusText(item.paymentStatus) }}
              </span>
            </td>
            <td :title="item.transactionId">
              {{ item.transactionId && item.transactionId.length > 15 ? item.transactionId.substring(0, 15) + '...' : item.transactionId || '-' }}
            </td>
            <td>{{ item.paymentTime ? formatDate(item.paymentTime) : '-' }}</td>
            <td class="action-buttons">
              <button
                class="action-btn view-btn"
                @click="handleViewDetail(item)"
              >
                详情
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="pagination" v-if="pagination.total > 0">
      <span class="pagination-info">
        共 {{ pagination.total }} 条记录
      </span>
      <div class="pagination-controls">
        <button
          class="page-btn"
          :disabled="pagination.current === 1"
          @click="pagination.current = 1; fetchPayments()"
        >
          首页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current === 1"
          @click="pagination.current--; fetchPayments()"
        >
          上一页
        </button>
        <span class="page-current">
          第 {{ pagination.current }} / {{ Math.ceil(pagination.total / pagination.size) || 1 }} 页
        </span>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current++; fetchPayments()"
        >
          下一页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current = Math.ceil(pagination.total / pagination.size); fetchPayments()"
        >
          末页
        </button>
      </div>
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
          <label>订单ID</label>
          <span>{{ currentPayment.orderId || '-' }}</span>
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
  color: #52c41a;
}

.stat-card.pending .stat-value {
  color: #faad14;
}

.stat-card.failed .stat-value {
  color: #ff4d4f;
}

.search-panel {
  background: white;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.search-row {
  display: flex;
  gap: 20px;
  margin-bottom: 16px;
}

.search-item {
  flex: 1;
}

.search-item label {
  display: block;
  margin-bottom: 8px;
  color: #333;
  font-weight: 500;
}

.search-item select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  box-sizing: border-box;
  background: white;
}

.search-item select:focus {
  outline: none;
  border-color: #1890ff;
}

.search-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.search-button {
  padding: 8px 20px;
  background-color: #1890ff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.search-button:hover {
  background-color: #40a9ff;
}

.reset-button {
  padding: 8px 20px;
  background-color: #f5f5f5;
  color: #666;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
}

.reset-button:hover {
  color: #1890ff;
  border-color: #1890ff;
}

.payments-table {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

table {
  width: 100%;
  border-collapse: collapse;
}

thead {
  background-color: #fafafa;
}

th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
  color: #333;
  border-bottom: 1px solid #f0f0f0;
}

td {
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
  color: #666;
}

tbody tr:hover {
  background-color: #fafafa;
}

.no-data {
  text-align: center;
  color: #999;
  padding: 40px !important;
}

.payment-no {
  font-family: monospace;
  font-size: 12px;
}

.amount {
  font-weight: 600;
  color: #52c41a;
}

.status-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 4px;
  color: white;
  font-size: 12px;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 4px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.view-btn {
  background-color: #1890ff;
  color: white;
}

.view-btn:hover {
  background-color: #40a9ff;
}

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 20px;
  padding: 16px;
  background: white;
  border-radius: 8px;
}

.pagination-info {
  color: #666;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-btn {
  padding: 6px 12px;
  border: 1px solid #d9d9d9;
  background: white;
  border-radius: 4px;
  cursor: pointer;
}

.page-btn:hover:not(:disabled) {
  color: #1890ff;
  border-color: #1890ff;
}

.page-btn:disabled {
  color: #d9d9d9;
  cursor: not-allowed;
}

.page-current {
  padding: 0 12px;
  color: #666;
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
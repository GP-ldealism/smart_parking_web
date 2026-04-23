<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getCouponPage, createCoupon, updateCoupon, deleteCoupon, getCouponStats, getCouponById, type Coupon, type PageResult, type CouponStats } from '../api/admin/adminCoupon'
import { Modal, message } from 'ant-design-vue'

const coupons = ref<Coupon[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchName = ref('')
const searchType = ref<number | undefined>(undefined)
const searchStatus = ref<number | undefined>(undefined)
const loading = ref(false)

const stats = ref<CouponStats | null>(null)
const modalVisible = ref(false)
const modalTitle = ref('创建优惠券')
const editingId = ref<number | null>(null)
const formState = ref<Partial<Coupon>>({
  name: '',
  code: '',
  type: 0,
  value: 0,
  minAmount: 0,
  startTime: '',
  endTime: '',
  status: 0
})

const detailVisible = ref(false)
const currentCoupon = ref<Coupon | null>(null)

onMounted(() => {
  fetchCoupons()
  fetchStats()
})

const fetchCoupons = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.value.current,
      size: pagination.value.size,
      name: searchName.value || undefined,
      type: searchType.value,
      status: searchStatus.value
    }
    const response = await getCouponPage(params)
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      coupons.value = result.records || []
      pagination.value.total = result.total || 0
    }
  } catch (error: any) {
    message.error('获取优惠券列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const fetchStats = async () => {
  try {
    const response = await getCouponStats()
    if (response.code === 20000) {
      stats.value = response.data as unknown as CouponStats
    }
  } catch (error: any) {
    console.error('获取优惠券统计失败:', error)
  }
}

const handleSearch = () => {
  pagination.value.current = 1
  fetchCoupons()
}

const handleReset = () => {
  searchName.value = ''
  searchType.value = undefined
  searchStatus.value = undefined
  pagination.value.current = 1
  fetchCoupons()
}

const openCreateModal = () => {
  modalTitle.value = '创建优惠券'
  editingId.value = null
  formState.value = {
    name: '',
    code: generateCouponCode(),
    type: 0,
    value: 10,
    minAmount: 0,
    startTime: new Date().toISOString().slice(0, 16),
    endTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    status: 0
  }
  modalVisible.value = true
}

const openEditModal = async (item: Coupon) => {
  modalTitle.value = '编辑优惠券'
  editingId.value = item.id!
  try {
    const response = await getCouponById(item.id!)
    if (response.code === 20000) {
      const data = response.data as unknown as Coupon
      formState.value = {
        ...data,
        startTime: data.startTime ? new Date(data.startTime).toISOString().slice(0, 16) : '',
        endTime: data.endTime ? new Date(data.endTime).toISOString().slice(0, 16) : ''
      }
    }
  } catch (error: any) {
    message.error('获取优惠券详情失败: ' + (error.message || '未知错误'))
  }
  modalVisible.value = true
}

const generateCouponCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

const handleSubmit = async () => {
  if (!formState.value.name) {
    message.error('请输入优惠券名称')
    return
  }
  if (!formState.value.code) {
    message.error('请输入优惠码')
    return
  }
  if (formState.value.value === undefined || formState.value.value < 0) {
    message.error('请输入有效的优惠值')
    return
  }

  try {
    const submitData = {
      ...formState.value,
      startTime: formState.value.startTime ? new Date(formState.value.startTime) : null,
      endTime: formState.value.endTime ? new Date(formState.value.endTime) : null
    }

    if (editingId.value) {
      const response = await updateCoupon(editingId.value!, submitData as Coupon)
      if (response.code === 20000) {
        message.success('更新优惠券成功')
        modalVisible.value = false
        fetchCoupons()
        fetchStats()
      } else {
        message.error(response.message || '更新优惠券失败')
      }
    } else {
      const response = await createCoupon(submitData as Coupon)
      if (response.code === 20000) {
        message.success('创建优惠券成功')
        modalVisible.value = false
        fetchCoupons()
        fetchStats()
      } else {
        message.error(response.message || '创建优惠券失败')
      }
    }
  } catch (error: any) {
    message.error((editingId.value ? '更新' : '创建') + '优惠券失败: ' + (error.message || '未知错误'))
  }
}

const handleDelete = (item: Coupon) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除优惠券 "${item.name}" 吗？此操作不可恢复。`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await deleteCoupon(item.id!)
        if (response.code === 20000) {
          message.success('删除优惠券成功')
          fetchCoupons()
          fetchStats()
        } else {
          message.error(response.message || '删除优惠券失败')
        }
      } catch (error: any) {
        message.error('删除优惠券失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleViewDetail = (item: Coupon) => {
  currentCoupon.value = { ...item }
  detailVisible.value = true
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}

const formatAmount = (amount: number | undefined) => {
  return amount ? '¥' + amount.toFixed(2) : '-'
}

const getTypeText = (type: number | undefined) => {
  switch (type) {
    case 0: return '满减'
    case 1: return '折扣'
    case 2: return '时长'
    default: return '-'
  }
}

const getStatusText = (status: number | undefined) => {
  switch (status) {
    case 0: return '未使用'
    case 1: return '已使用'
    case 2: return '已过期'
    default: return '-'
  }
}

const getStatusColor = (status: number | undefined) => {
  switch (status) {
    case 0: return '#52c41a'
    case 1: return '#1890ff'
    case 2: return '#ff4d4f'
    default: return '#999'
  }
}
</script>

<template>
  <div class="admin-coupons">
    <div class="page-header">
      <h1>优惠券管理</h1>
    </div>

    <div class="stats-panel" v-if="stats">
      <div class="stat-card">
        <div class="stat-value">{{ stats.totalCount }}</div>
        <div class="stat-label">总优惠券数</div>
      </div>
      <div class="stat-card unused">
        <div class="stat-value">{{ stats.unusedCount }}</div>
        <div class="stat-label">未使用</div>
      </div>
      <div class="stat-card used">
        <div class="stat-value">{{ stats.usedCount }}</div>
        <div class="stat-label">已使用</div>
      </div>
      <div class="stat-card expired">
        <div class="stat-value">{{ stats.expiredCount }}</div>
        <div class="stat-label">已过期</div>
      </div>
    </div>

    <div class="search-panel">
      <div class="search-row">
        <div class="search-item">
          <label>优惠券名称</label>
          <input
            type="text"
            v-model="searchName"
            placeholder="搜索优惠券名称..."
            @keyup.enter="handleSearch"
          />
        </div>
        <div class="search-item">
          <label>类型</label>
          <select v-model="searchType" @change="handleSearch">
            <option :value="undefined">全部</option>
            <option :value="0">满减</option>
            <option :value="1">折扣</option>
            <option :value="2">时长</option>
          </select>
        </div>
        <div class="search-item">
          <label>状态</label>
          <select v-model="searchStatus" @change="handleSearch">
            <option :value="undefined">全部</option>
            <option :value="0">未使用</option>
            <option :value="1">已使用</option>
            <option :value="2">已过期</option>
          </select>
        </div>
      </div>
      <div class="search-actions">
        <button class="search-button" @click="handleSearch">搜索</button>
        <button class="reset-button" @click="handleReset">重置</button>
        <button class="create-button" @click="openCreateModal">创建优惠券</button>
      </div>
    </div>

    <div class="coupons-table">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>优惠码</th>
            <th>名称</th>
            <th>类型</th>
            <th>优惠值</th>
            <th>最低消费</th>
            <th>有效期</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="coupons.length === 0">
            <td colspan="9" class="no-data">暂无优惠券数据</td>
          </tr>
          <tr v-for="item in coupons" :key="item.id">
            <td>{{ item.id }}</td>
            <td>
              <span class="coupon-code">{{ item.code }}</span>
            </td>
            <td>{{ item.name }}</td>
            <td>{{ getTypeText(item.type) }}</td>
            <td>{{ formatAmount(item.value as unknown as number) }}</td>
            <td>{{ formatAmount(item.minAmount as unknown as number) }}</td>
            <td>
              <span class="date-range">
                {{ item.endTime ? formatDate(item.endTime as unknown as string).split(' ')[0] : '-' }}
              </span>
            </td>
            <td>
              <span
                class="status-badge"
                :style="{ backgroundColor: getStatusColor(item.status) }"
              >
                {{ getStatusText(item.status) }}
              </span>
            </td>
            <td class="action-buttons">
              <button
                class="action-btn view-btn"
                @click="handleViewDetail(item)"
              >
                详情
              </button>
              <button
                class="action-btn edit-btn"
                @click="openEditModal(item)"
              >
                编辑
              </button>
              <button
                class="action-btn delete-btn"
                @click="handleDelete(item)"
              >
                删除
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
          @click="pagination.current = 1; fetchCoupons()"
        >
          首页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current === 1"
          @click="pagination.current--; fetchCoupons()"
        >
          上一页
        </button>
        <span class="page-current">
          第 {{ pagination.current }} / {{ Math.ceil(pagination.total / pagination.size) || 1 }} 页
        </span>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current++; fetchCoupons()"
        >
          下一页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current = Math.ceil(pagination.total / pagination.size); fetchCoupons()"
        >
          末页
        </button>
      </div>
    </div>

    <Modal
      v-model:open="modalVisible"
      :title="modalTitle"
      @ok="handleSubmit"
      ok-text="确认"
      cancel-text="取消"
    >
      <div class="form-item">
        <label>优惠券名称 <span class="required">*</span></label>
        <input
          type="text"
          v-model="formState.name"
          placeholder="请输入优惠券名称"
        />
      </div>
      <div class="form-item">
        <label>优惠码 <span class="required">*</span></label>
        <input
          type="text"
          v-model="formState.code"
          placeholder="请输入优惠码"
        />
      </div>
      <div class="form-row">
        <div class="form-item">
          <label>类型</label>
          <select v-model="formState.type">
            <option :value="0">满减</option>
            <option :value="1">折扣</option>
            <option :value="2">时长</option>
          </select>
        </div>
        <div class="form-item">
          <label>优惠值</label>
          <input
            type="number"
            v-model="formState.value"
            placeholder="优惠值"
            min="0"
            step="0.01"
          />
        </div>
      </div>
      <div class="form-item">
        <label>最低消费</label>
        <input
          type="number"
          v-model="formState.minAmount"
          placeholder="最低消费金额（0表示无限制）"
          min="0"
          step="0.01"
        />
      </div>
      <div class="form-row">
        <div class="form-item">
          <label>开始时间</label>
          <input
            type="datetime-local"
            v-model="formState.startTime"
          />
        </div>
        <div class="form-item">
          <label>结束时间</label>
          <input
            type="datetime-local"
            v-model="formState.endTime"
          />
        </div>
      </div>
    </Modal>

    <Modal
      v-model:open="detailVisible"
      title="优惠券详情"
      :footer="null"
      ok-text="确认"
      cancel-text="关闭"
    >
      <div class="detail-content" v-if="currentCoupon">
        <div class="detail-item">
          <label>优惠券ID</label>
          <span>{{ currentCoupon.id }}</span>
        </div>
        <div class="detail-item">
          <label>优惠码</label>
          <span class="coupon-code">{{ currentCoupon.code }}</span>
        </div>
        <div class="detail-item">
          <label>名称</label>
          <span>{{ currentCoupon.name }}</span>
        </div>
        <div class="detail-item">
          <label>类型</label>
          <span>{{ getTypeText(currentCoupon.type) }}</span>
        </div>
        <div class="detail-item">
          <label>优惠值</label>
          <span>{{ formatAmount(currentCoupon.value as unknown as number) }}</span>
        </div>
        <div class="detail-item">
          <label>最低消费</label>
          <span>{{ formatAmount(currentCoupon.minAmount as unknown as number) }}</span>
        </div>
        <div class="detail-item">
          <label>有效期开始</label>
          <span>{{ currentCoupon.startTime ? formatDate(currentCoupon.startTime as unknown as string) : '-' }}</span>
        </div>
        <div class="detail-item">
          <label>有效期结束</label>
          <span>{{ currentCoupon.endTime ? formatDate(currentCoupon.endTime as unknown as string) : '-' }}</span>
        </div>
        <div class="detail-item">
          <label>状态</label>
          <span
            class="status-badge"
            :style="{ backgroundColor: getStatusColor(currentCoupon.status) }"
          >
            {{ getStatusText(currentCoupon.status) }}
          </span>
        </div>
        <div class="detail-item">
          <label>所属用户</label>
          <span>{{ currentCoupon.userId ? '用户ID: ' + currentCoupon.userId : '通用券' }}</span>
        </div>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.admin-coupons {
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

.stat-card.unused .stat-value {
  color: #52c41a;
}

.stat-card.used .stat-value {
  color: #1890ff;
}

.stat-card.expired .stat-value {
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

.search-item input,
.search-item select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  box-sizing: border-box;
}

.search-item input:focus,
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

.create-button {
  padding: 8px 20px;
  background-color: #52c41a;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.create-button:hover {
  background-color: #73d13d;
}

.coupons-table {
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

.coupon-code {
  font-family: monospace;
  font-weight: 600;
  color: #1890ff;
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

.edit-btn {
  background-color: #faad14;
  color: white;
}

.edit-btn:hover {
  background-color: #ffc53d;
}

.delete-btn {
  background-color: #ff4d4f;
  color: white;
}

.delete-btn:hover {
  background-color: #ff7875;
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

.form-item {
  margin-bottom: 16px;
}

.form-item label {
  display: block;
  margin-bottom: 8px;
  color: #333;
  font-weight: 500;
}

.form-item .required {
  color: #ff4d4f;
}

.form-item input,
.form-item select,
.form-item textarea {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  box-sizing: border-box;
}

.form-item input:focus,
.form-item select:focus,
.form-item textarea:focus {
  outline: none;
  border-color: #1890ff;
}

.form-row {
  display: flex;
  gap: 16px;
}

.form-row .form-item {
  flex: 1;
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
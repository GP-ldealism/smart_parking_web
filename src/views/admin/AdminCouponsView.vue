<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getCouponPage,
   createCoupon,
    updateCoupon,
     deleteCoupon,
      getCouponStats, getCouponById, pushCoupon, type Coupon, type PageResult, type CouponStats, type CouponPushDTO } from '../../api/admin/adminCoupon'
import { Modal, message } from 'ant-design-vue'
import dayjs from 'dayjs'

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

// 推送优惠券相关
const pushModalVisible = ref(false)
const pushFormState = ref<CouponPushDTO>({
  name: '',
  type: 0,
  value: 10,
  minAmount: 0,
  startTime: dayjs(),
  endTime: dayjs().add(30, 'day'),
  code: '',
  pushScope: 0,
  userIds: []
})
const pushLoading = ref(false)
const userIdsInput = ref('')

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

const handleTableChange = (pag: { current: number; pageSize: number }) => {
  pagination.value.current = pag.current
  pagination.value.size = pag.pageSize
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

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
    key: 'id'
  },
  {
    title: '优惠码',
    dataIndex: 'code',
    key: 'code'
  },
  {
    title: '名称',
    dataIndex: 'name',
    key: 'name'
  },
  {
    title: '类型',
    dataIndex: 'type',
    key: 'type'
  },
  {
    title: '优惠值',
    dataIndex: 'value',
    key: 'value'
  },
  {
    title: '最低消费',
    dataIndex: 'minAmount',
    key: 'minAmount'
  },
  {
    title: '有效期',
    dataIndex: 'endTime',
    key: 'endTime'
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status'
  },
  {
    title: '操作',
    key: 'action'
  }
]

const paginationConfig = computed(() => ({
  current: pagination.value.current,
  pageSize: pagination.value.size,
  total: pagination.value.total,
  showSizeChanger: true,
  showTotal: (total: number) => `共 ${total} 条记录`
}))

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
    case 0: return 'success'
    case 1: return 'processing'
    case 2: return 'error'
    default: return 'default'
  }
}

// 推送优惠券相关函数
const openPushModal = () => {
  pushFormState.value = {
    name: '',
    type: 0,
    value: 10,
    minAmount: 0,
    startTime: dayjs(),
    endTime: dayjs().add(30, 'day'),
    code: '',
    pushScope: 0,
    userIds: []
  }
  userIdsInput.value = ''
  pushModalVisible.value = true
}

const handlePushSubmit = async () => {
  if (!pushFormState.value.name) {
    message.error('请输入优惠券名称')
    return
  }
  if (pushFormState.value.value === undefined || pushFormState.value.value < 0) {
    message.error('请输入有效的优惠值')
    return
  }
  if (!pushFormState.value.startTime || !pushFormState.value.endTime) {
    message.error('请选择有效期')
    return
  }
  if (dayjs(pushFormState.value.endTime).isBefore(dayjs(pushFormState.value.startTime)) || dayjs(pushFormState.value.endTime).isSame(dayjs(pushFormState.value.startTime))) {
    message.error('结束时间必须大于开始时间')
    return
  }
  if (pushFormState.value.pushScope === 1 && !userIdsInput.value.trim()) {
    message.error('请输入指定用户ID')
    return
  }

  pushLoading.value = true
  try {
    const submitData: CouponPushDTO = {
      ...pushFormState.value,
      startTime: dayjs(pushFormState.value.startTime).toISOString(),
      endTime: dayjs(pushFormState.value.endTime).toISOString()
    }

    if (pushFormState.value.pushScope === 1) {
      submitData.userIds = userIdsInput.value.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id))
    }

    const response = await pushCoupon(submitData)
    if (response.code === 20000) {
      message.success('优惠券推送成功')
      pushModalVisible.value = false
      fetchCoupons()
      fetchStats()
    } else {
      message.error(response.message || '优惠券推送失败')
    }
  } catch (error: any) {
    message.error('优惠券推送失败: ' + (error.message || '未知错误'))
  } finally {
    pushLoading.value = false
  }
}
</script>

<template>
  <div class="admin-coupons">
    <div class="page-header">
      <h1>优惠券管理</h1>
      <a-button type="primary" @click="openPushModal">推送优惠券</a-button>
    </div>

    <a-row :gutter="16" class="stats-panel" v-if="stats">
      <a-col :span="6">
        <a-card>
          <a-statistic title="总优惠券数" :value="stats.totalCount" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic title="未使用" :value="stats.unusedCount" value-style="{ color: '#52c41a' }" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic title="已使用" :value="stats.usedCount" value-style="{ color: '#1890ff' }" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic title="已过期" :value="stats.expiredCount" value-style="{ color: '#ff4d4f' }" />
        </a-card>
      </a-col>
    </a-row>

    <div class="search-panel">
      <a-row :gutter="16">
        <a-col :span="6">
          <a-input
            v-model:value="searchName"
            placeholder="搜索优惠券名称..."
            @keyup.enter="handleSearch"
          />
        </a-col>
        <a-col :span="4">
          <a-select
            v-model:value="searchType"
            placeholder="类型"
            allowClear
            @change="handleSearch"
          >
            <a-select-option :value="0">满减</a-select-option>
            <a-select-option :value="1">折扣</a-select-option>
            <a-select-option :value="2">时长</a-select-option>
          </a-select>
        </a-col>
        <a-col :span="4">
          <a-select
            v-model:value="searchStatus"
            placeholder="状态"
            allowClear
            @change="handleSearch"
          >
            <a-select-option :value="0">未使用</a-select-option>
            <a-select-option :value="1">已使用</a-select-option>
            <a-select-option :value="2">已过期</a-select-option>
          </a-select>
        </a-col>
        <a-col :span="10">
          <a-space>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
            <a-button @click="handleReset">重置</a-button>
          </a-space>
        </a-col>
      </a-row>
    </div>

    <a-table
      :columns="columns"
      :data-source="coupons"
      :loading="loading"
      :pagination="paginationConfig"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'code'">
          <span class="coupon-code">{{ record.code }}</span>
        </template>
        <template v-else-if="column.key === 'type'">
          {{ getTypeText(record.type) }}
        </template>
        <template v-else-if="column.key === 'value'">
          {{ formatAmount(record.value as unknown as number) }}
        </template>
        <template v-else-if="column.key === 'minAmount'">
          {{ formatAmount(record.minAmount as unknown as number) }}
        </template>
        <template v-else-if="column.key === 'endTime'">
          {{ record.endTime ? formatDate(record.endTime as unknown as string).split(' ')[0] : '-' }}
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="getStatusColor(record.status)">
            {{ getStatusText(record.status) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button
              type="link"
              @click="handleViewDetail(record)"
            >
              详情
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="modalVisible"
      :title="modalTitle"
      @ok="handleSubmit"
      ok-text="确认"
      cancel-text="取消"
    >
      <a-form layout="vertical">
        <a-form-item label="优惠券名称" required>
          <a-input
            v-model:value="formState.name"
            placeholder="请输入优惠券名称"
          />
        </a-form-item>
        <a-form-item label="优惠码" required>
          <a-input
            v-model:value="formState.code"
            placeholder="请输入优惠码"
          />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="类型">
              <a-select v-model:value="formState.type">
                <a-select-option :value="0">满减</a-select-option>
                <a-select-option :value="1">折扣</a-select-option>
                <a-select-option :value="2">时长</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="优惠值">
              <a-input-number
                v-model:value="formState.value"
                placeholder="优惠值"
                :min="0"
                :precision="2"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="最低消费">
          <a-input-number
            v-model:value="formState.minAmount"
            placeholder="最低消费金额（0表示无限制）"
            :min="0"
            :precision="2"
            style="width: 100%"
          />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="开始时间">
              <a-date-picker
                v-model:value="formState.startTime"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="结束时间">
              <a-date-picker
                v-model:value="formState.endTime"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-modal>

    <a-modal
      v-model:open="detailVisible"
      title="优惠券详情"
      :footer="null"
    >
      <a-descriptions :column="2" bordered v-if="currentCoupon">
        <a-descriptions-item label="优惠券ID">{{ currentCoupon.id }}</a-descriptions-item>
        <a-descriptions-item label="优惠码">
          <span class="coupon-code">{{ currentCoupon.code }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="名称">{{ currentCoupon.name }}</a-descriptions-item>
        <a-descriptions-item label="类型">{{ getTypeText(currentCoupon.type) }}</a-descriptions-item>
        <a-descriptions-item label="优惠值">{{ formatAmount(currentCoupon.value as unknown as number) }}</a-descriptions-item>
        <a-descriptions-item label="最低消费">{{ formatAmount(currentCoupon.minAmount as unknown as number) }}</a-descriptions-item>
        <a-descriptions-item label="有效期开始">
          {{ currentCoupon.startTime ? formatDate(currentCoupon.startTime as unknown as string) : '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="有效期结束">
          {{ currentCoupon.endTime ? formatDate(currentCoupon.endTime as unknown as string) : '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-tag :color="getStatusColor(currentCoupon.status)">
            {{ getStatusText(currentCoupon.status) }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="所属用户">
          {{ currentCoupon.userId ? '用户ID: ' + currentCoupon.userId : '通用券' }}
        </a-descriptions-item>
      </a-descriptions>
    </a-modal>

    <!-- 推送优惠券弹框 -->
    <a-modal
      v-model:open="pushModalVisible"
      title="推送优惠券"
      @ok="handlePushSubmit"
      ok-text="立即推送"
      cancel-text="取消"
      :confirm-loading="pushLoading"
      width="600px"
    >
      <a-form layout="vertical">
        <a-form-item label="优惠券名称" required>
          <a-input
            v-model:value="pushFormState.name"
            placeholder="请输入优惠券名称，如：新用户专享优惠券"
          />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="优惠券类型" required>
              <a-select v-model:value="pushFormState.type">
                <a-select-option :value="0">满减</a-select-option>
                <a-select-option :value="1">折扣</a-select-option>
                <a-select-option :value="2">时长</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="优惠值" required>
              <a-input-number
                v-model:value="pushFormState.value"
                placeholder="优惠值"
                :min="0"
                :precision="2"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="最低消费">
          <a-input-number
            v-model:value="pushFormState.minAmount"
            placeholder="最低消费金额（0表示无限制）"
            :min="0"
            :precision="2"
            style="width: 100%"
          />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="开始时间" required>
              <a-date-picker
                v-model:value="pushFormState.startTime"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="结束时间" required>
              <a-date-picker
                v-model:value="pushFormState.endTime"
                show-time
                format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="优惠码">
          <a-input
            v-model:value="pushFormState.code"
            placeholder="留空自动生成"
          />
        </a-form-item>
        <a-form-item label="推送范围" required>
          <a-radio-group v-model:value="pushFormState.pushScope">
            <a-radio :value="0">所有用户</a-radio>
            <a-radio :value="1">指定用户</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item v-if="pushFormState.pushScope === 1" label="用户ID" required>
          <a-textarea
            v-model:value="userIdsInput"
            placeholder="请输入用户ID，多个ID用逗号分隔"
            :rows="3"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.admin-coupons {
  max-width: 1600px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.page-header h1 {
  margin: 0;
  color: #333;
}

.stats-panel {
  margin-bottom: 20px;
}

.search-panel {
  background: white;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.coupon-code {
  font-family: 'Courier New', monospace;
  font-weight: 600;
  color: #1890ff;
}
</style>
<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getBlacklistPage,
   addBlacklist, 
   removeBlacklist, 
   updateBlacklist, 
   getBlacklistById, type Blacklist, type PageResult } from '../../api/admin/adminBlacklist'
import { Modal, message } from 'ant-design-vue'
import dayjs from 'dayjs'

const blacklists = ref<Blacklist[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchPlateNumber = ref('')
const searchReason = ref('')
const loading = ref(false)

const modalVisible = ref(false)
const modalTitle = ref('添加黑名单')
const editingId = ref<number | null>(null)
const formState = ref<Partial<Blacklist>>({
  plateNumber: '',
  reason: '',
  expireTime: ''
})

const detailVisible = ref(false)
const currentBlacklist = ref<Blacklist | null>(null)

onMounted(() => {
  fetchBlacklists()
})

const fetchBlacklists = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.value.current,
      size: pagination.value.size,
      plateNumber: searchPlateNumber.value || undefined,
      reason: searchReason.value || undefined
    }
    const response = await getBlacklistPage(params)
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      blacklists.value = result.records || []
      pagination.value.total = result.total || 0
    }
  } catch (error: any) {
    message.error('获取黑名单列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.value.current = 1
  fetchBlacklists()
}

const handleReset = () => {
  searchPlateNumber.value = ''
  searchReason.value = ''
  pagination.value.current = 1
  fetchBlacklists()
}

const openCreateModal = () => {
  modalTitle.value = '添加黑名单'
  editingId.value = null
  formState.value = {
    plateNumber: '',
    reason: '',
    expireTime: ''
  }
  modalVisible.value = true
}

const openEditModal = async (item: Blacklist) => {
  modalTitle.value = '编辑黑名单'
  editingId.value = item.id!
  try {
    const response = await getBlacklistById(item.id!)
    if (response.code === 20000) {
      const data = { ...response.data }
      // 将字符串日期转换为dayjs对象
      if (data.expireTime) {
        data.expireTime = dayjs(data.expireTime) as any
      }
      formState.value = data
    }
  } catch (error: any) {
    message.error('获取黑名单详情失败: ' + (error.message || '未知错误'))
  }
  modalVisible.value = true
}

const handleSubmit = async () => {
  if (!formState.value.plateNumber) {
    message.error('请输入车牌号')
    return
  }
  if (!formState.value.reason) {
    message.error('请输入加入原因')
    return
  }

  try {
    // 将dayjs对象转换为字符串格式
    const submitData = { ...formState.value }
    if (submitData.expireTime) {
      submitData.expireTime = dayjs(submitData.expireTime as any).format('YYYY-MM-DD HH:mm:ss') as any
    }

    if (editingId.value) {
      const response = await updateBlacklist(editingId.value, submitData as Blacklist)
      if (response.code === 20000) {
        message.success('更新黑名单成功')
        modalVisible.value = false
        fetchBlacklists()
      } else {
        message.error(response.message || '更新黑名单失败')
      }
    } else {
      const response = await addBlacklist(submitData as Blacklist)
      if (response.code === 20000) {
        message.success('添加黑名单成功')
        modalVisible.value = false
        fetchBlacklists()
      } else {
        message.error(response.message || '添加黑名单失败')
      }
    }
  } catch (error: any) {
    message.error((editingId.value ? '更新' : '添加') + '黑名单失败: ' + (error.message || '未知错误'))
  }
}

const handleDelete = (item: Blacklist) => {
  Modal.confirm({
    title: '确认移除',
    content: `确定要将车牌 "${item.plateNumber}" 从黑名单中移除吗？`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await removeBlacklist(item.id!)
        if (response.code === 20000) {
          message.success('移除黑名单成功')
          fetchBlacklists()
        } else {
          message.error(response.message || '移除黑名单失败')
        }
      } catch (error: any) {
        message.error('移除黑名单失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleViewDetail = (item: Blacklist) => {
  currentBlacklist.value = { ...item }
  detailVisible.value = true
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}

const formatExpireDate = (date: string | undefined) => {
  if (!date) return '永久有效'
  const d = new Date(date)
  const now = new Date()
  if (d < now) return '已过期'
  return d.toLocaleString('zh-CN')
}

const isExpired = (date: string | undefined) => {
  if (!date) return false
  return new Date(date) < new Date()
}

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
    key: 'id'
  },
  {
    title: '车牌号',
    dataIndex: 'plateNumber',
    key: 'plateNumber'
  },
  {
    title: '加入原因',
    dataIndex: 'reason',
    key: 'reason'
  },
  {
    title: '过期时间',
    dataIndex: 'expireTime',
    key: 'expireTime'
  },
  {
    title: '添加时间',
    dataIndex: 'createTime',
    key: 'createTime'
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
</script>

<template>
  <div class="admin-blacklist">
    <div class="page-header">
      <h1>黑名单管理</h1>
    </div>

    <div class="search-panel">
      <a-row :gutter="16">
        <a-col :span="8">
          <a-input
            v-model:value="searchPlateNumber"
            placeholder="搜索车牌号..."
            @keyup.enter="handleSearch"
          />
        </a-col>
        <a-col :span="8">
          <a-input
            v-model:value="searchReason"
            placeholder="搜索加入原因..."
            @keyup.enter="handleSearch"
          />
        </a-col>
        <a-col :span="8">
          <a-space>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
            <a-button @click="handleReset">重置</a-button>
            <a-button type="primary" danger @click="openCreateModal">添加黑名单</a-button>
          </a-space>
        </a-col>
      </a-row>
    </div>

    <a-table
      :columns="columns"
      :data-source="blacklists"
      :loading="loading"
      :pagination="paginationConfig"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'plateNumber'">
          <span class="plate-number">{{ record.plateNumber }}</span>
        </template>
        <template v-else-if="column.key === 'reason'">
          <span :title="record.reason">
            {{ record.reason && record.reason.length > 20 ? record.reason.substring(0, 20) + '...' : record.reason || '-' }}
          </span>
        </template>
        <template v-else-if="column.key === 'expireTime'">
          <span :class="{ 'expired': isExpired(record.expireTime as unknown as string) }">
            {{ formatExpireDate(record.expireTime as unknown as string) }}
          </span>
        </template>
        <template v-else-if="column.key === 'createTime'">
          {{ formatDate(record.createTime as unknown as string) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button
              type="link"
              @click="handleViewDetail(record)"
            >
              详情
            </a-button>
            <a-button
              type="link"
              @click="openEditModal(record)"
            >
              编辑
            </a-button>
            <a-button
              type="link"
              danger
              @click="handleDelete(record)"
            >
              移除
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
        <a-form-item label="车牌号" required>
          <a-input
            v-model:value="formState.plateNumber"
            placeholder="请输入车牌号"
          />
        </a-form-item>
        <a-form-item label="加入原因" required>
          <a-textarea
            v-model:value="formState.reason"
            placeholder="请输入加入黑名单的原因"
            :rows="3"
          />
        </a-form-item>
        <a-form-item label="过期时间">
          <a-date-picker
            v-model:value="formState.expireTime"
            show-time
            format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%"
          />
          <div class="form-hint">留空表示永久有效</div>
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal
      v-model:open="detailVisible"
      title="黑名单详情"
      :footer="null"
    >
      <a-descriptions :column="2" bordered v-if="currentBlacklist">
        <a-descriptions-item label="黑名单ID">{{ currentBlacklist.id }}</a-descriptions-item>
        <a-descriptions-item label="车牌号">
          <span class="plate-number">{{ currentBlacklist.plateNumber }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="过期时间">
          {{ currentBlacklist.expireTime ? formatExpireDate(currentBlacklist.expireTime as unknown as string) : '永久有效' }}
        </a-descriptions-item>
        <a-descriptions-item label="添加时间">
          {{ formatDate(currentBlacklist.createTime as unknown as string) }}
        </a-descriptions-item>
        <a-descriptions-item label="加入原因" :span="2">
          <div class="content-text">{{ currentBlacklist.reason }}</div>
        </a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<style scoped>
.admin-blacklist {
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

.search-panel {
  background: white;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.plate-number {
  font-weight: 600;
  color: #333;
}

.expired {
  color: #ff4d4f;
}

.form-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #999;
}

.content-text {
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.6;
}
</style>
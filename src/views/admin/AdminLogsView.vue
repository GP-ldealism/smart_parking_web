<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getLogPage, type SysLog, type PageResult } from '../../api/admin/adminLog'
import { Modal, message } from 'ant-design-vue'

const logs = ref<SysLog[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchUserId = ref('')
const searchContent = ref('')
const loading = ref(false)

const detailVisible = ref(false)
const currentLog = ref<SysLog | null>(null)

onMounted(() => {
  fetchLogs()
})

const fetchLogs = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.value.current,
      size: pagination.value.size,
      userId: searchUserId.value ? Number(searchUserId.value) : undefined,
      content: searchContent.value || undefined
    }
    const response = await getLogPage(params)
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      logs.value = result.records || []
      pagination.value.total = result.total || 0
    }
  } catch (error: any) {
    message.error('获取日志列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.value.current = 1
  fetchLogs()
}

const handleReset = () => {
  searchUserId.value = ''
  searchContent.value = ''
  pagination.value.current = 1
  fetchLogs()
}

const handleTableChange = (pag: { current: number; pageSize: number }) => {
  pagination.value.current = pag.current
  pagination.value.size = pag.pageSize
  fetchLogs()
}

const handleViewDetail = (log: SysLog) => {
  currentLog.value = { ...log }
  detailVisible.value = true
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}

const getContentPreview = (content: string | undefined) => {
  if (!content) return '-'
  return content.length > 50 ? content.substring(0, 50) + '...' : content
}

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
    key: 'id'
  },
  {
    title: '用户ID',
    dataIndex: 'userId',
    key: 'userId'
  },
  {
    title: '操作内容',
    dataIndex: 'content',
    key: 'content'
  },
  {
    title: 'IP地址',
    dataIndex: 'ip',
    key: 'ip'
  },
  {
    title: '操作时间',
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
  <div class="admin-logs">
    <div class="page-header">
      <h1>系统日志</h1>
    </div>

    <div class="search-panel">
      <a-row :gutter="16">
        <a-col :span="8">
          <a-input
            v-model:value="searchUserId"
            placeholder="搜索用户ID..."
            @keyup.enter="handleSearch"
          />
        </a-col>
        <a-col :span="8">
          <a-input
            v-model:value="searchContent"
            placeholder="搜索操作内容..."
            @keyup.enter="handleSearch"
          />
        </a-col>
        <a-col :span="8">
          <a-space>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
            <a-button @click="handleReset">重置</a-button>
          </a-space>
        </a-col>
      </a-row>
    </div>

    <a-table
      :columns="columns"
      :data-source="logs"
      :loading="loading"
      :pagination="paginationConfig"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'content'">
          <span :title="record.content">
            {{ getContentPreview(record.content) }}
          </span>
        </template>
        <template v-else-if="column.key === 'createTime'">
          {{ formatDate(record.createTime as unknown as string) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button
            type="link"
            @click="handleViewDetail(record)"
          >
            详情
          </a-button>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="detailVisible"
      title="日志详情"
      :footer="null"
    >
      <a-descriptions :column="2" bordered v-if="currentLog">
        <a-descriptions-item label="日志ID">{{ currentLog.id }}</a-descriptions-item>
        <a-descriptions-item label="用户ID">{{ currentLog.userId || '-' }}</a-descriptions-item>
        <a-descriptions-item label="IP地址">{{ currentLog.ip || '-' }}</a-descriptions-item>
        <a-descriptions-item label="操作时间">{{ formatDate(currentLog.createTime as unknown as string) }}</a-descriptions-item>
        <a-descriptions-item label="操作内容" :span="2">
          <div class="content-text">{{ currentLog.content }}</div>
        </a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<style scoped>
.admin-logs {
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

.content-text {
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.6;
}
</style>
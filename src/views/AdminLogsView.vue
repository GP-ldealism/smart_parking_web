<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getLogPage, type SysLog, type PageResult } from '../api/admin/adminLog'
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
</script>

<template>
  <div class="admin-logs">
    <div class="page-header">
      <h1>系统日志</h1>
    </div>

    <div class="search-panel">
      <div class="search-row">
        <div class="search-item">
          <label>用户ID</label>
          <input
            type="text"
            v-model="searchUserId"
            placeholder="搜索用户ID..."
            @keyup.enter="handleSearch"
          />
        </div>
        <div class="search-item">
          <label>操作内容</label>
          <input
            type="text"
            v-model="searchContent"
            placeholder="搜索操作内容..."
            @keyup.enter="handleSearch"
          />
        </div>
      </div>
      <div class="search-actions">
        <button class="search-button" @click="handleSearch">搜索</button>
        <button class="reset-button" @click="handleReset">重置</button>
      </div>
    </div>

    <div class="logs-table">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>用户ID</th>
            <th>操作内容</th>
            <th>IP地址</th>
            <th>操作时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="logs.length === 0">
            <td colspan="6" class="no-data">暂无日志数据</td>
          </tr>
          <tr v-for="log in logs" :key="log.id">
            <td>{{ log.id }}</td>
            <td>{{ log.userId || '-' }}</td>
            <td :title="log.content">
              {{ getContentPreview(log.content) }}
            </td>
            <td>{{ log.ip || '-' }}</td>
            <td>{{ formatDate(log.createTime as unknown as string) }}</td>
            <td class="action-buttons">
              <button
                class="action-btn view-btn"
                @click="handleViewDetail(log)"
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
          @click="pagination.current = 1; fetchLogs()"
        >
          首页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current === 1"
          @click="pagination.current--; fetchLogs()"
        >
          上一页
        </button>
        <span class="page-current">
          第 {{ pagination.current }} / {{ Math.ceil(pagination.total / pagination.size) || 1 }} 页
        </span>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current++; fetchLogs()"
        >
          下一页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current = Math.ceil(pagination.total / pagination.size); fetchLogs()"
        >
          末页
        </button>
      </div>
    </div>

    <Modal
      v-model:open="detailVisible"
      title="日志详情"
      :footer="null"
      ok-text="确认"
      cancel-text="关闭"
    >
      <div class="detail-content" v-if="currentLog">
        <div class="detail-item">
          <label>日志ID</label>
          <span>{{ currentLog.id }}</span>
        </div>
        <div class="detail-item">
          <label>用户ID</label>
          <span>{{ currentLog.userId || '-' }}</span>
        </div>
        <div class="detail-item">
          <label>IP地址</label>
          <span>{{ currentLog.ip || '-' }}</span>
        </div>
        <div class="detail-item">
          <label>操作时间</label>
          <span>{{ formatDate(currentLog.createTime as unknown as string) }}</span>
        </div>
        <div class="detail-item full-width">
          <label>操作内容</label>
          <span class="content-text">{{ currentLog.content }}</span>
        </div>
      </div>
    </Modal>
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

.search-item input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  box-sizing: border-box;
}

.search-item input:focus {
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

.logs-table {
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

.detail-item.full-width {
  width: 100%;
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

.content-text {
  display: block;
  padding: 12px;
  background-color: #f5f5f5;
  border-radius: 6px;
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.6;
}
</style>
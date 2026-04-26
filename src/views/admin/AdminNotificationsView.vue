<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getNotificationPage, 
  createNotification, 
  deleteNotification,
   getNotificationStats, 
   getNotificationById, 
   batchMarkAsRead, 
   markAsRead, type Notification, type PageResult, type NotificationStats } from '../../api/admin/adminNotification'
import { Modal, message } from 'ant-design-vue'

const notifications = ref<Notification[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchTitle = ref('')
const searchType = ref<number | undefined>(undefined)
const searchIsRead = ref<number | undefined>(undefined)
const loading = ref(false)

const stats = ref<NotificationStats | null>(null)
const modalVisible = ref(false)
const modalTitle = ref('创建通知')
const formState = ref<Partial<Notification>>({
  userId: undefined,
  title: '',
  content: '',
  type: 0,
  isRead: 0
})

const detailVisible = ref(false)
const currentNotification = ref<Notification | null>(null)

onMounted(() => {
  fetchNotifications()
  fetchStats()
})

const fetchNotifications = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.value.current,
      size: pagination.value.size,
      title: searchTitle.value || undefined,
      type: searchType.value,
      isRead: searchIsRead.value
    }
    const response = await getNotificationPage(params)
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      notifications.value = result.records || []
      pagination.value.total = result.total || 0
    }
  } catch (error: any) {
    message.error('获取通知列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const fetchStats = async () => {
  try {
    const response = await getNotificationStats()
    if (response.code === 20000) {
      stats.value = response.data as unknown as NotificationStats
    }
  } catch (error: any) {
    console.error('获取通知统计失败:', error)
  }
}

const handleSearch = () => {
  pagination.value.current = 1
  fetchNotifications()
}

const handleReset = () => {
  searchTitle.value = ''
  searchType.value = undefined
  searchIsRead.value = undefined
  pagination.value.current = 1
  fetchNotifications()
}

const openCreateModal = () => {
  modalTitle.value = '创建通知'
  formState.value = {
    userId: undefined,
    title: '',
    content: '',
    type: 0,
    isRead: 0
  }
  modalVisible.value = true
}

const handleSubmit = async () => {
  if (!formState.value.title) {
    message.error('请输入通知标题')
    return
  }
  if (!formState.value.content) {
    message.error('请输入通知内容')
    return
  }

  try {
    const response = await createNotification(formState.value as Notification)
    if (response.code === 20000) {
      message.success('创建通知成功')
      modalVisible.value = false
      fetchNotifications()
      fetchStats()
    } else {
      message.error(response.message || '创建通知失败')
    }
  } catch (error: any) {
    message.error('创建通知失败: ' + (error.message || '未知错误'))
  }
}

const handleDelete = (item: Notification) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除通知 "${item.title}" 吗？`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await deleteNotification(item.id!)
        if (response.code === 20000) {
          message.success('删除通知成功')
          fetchNotifications()
          fetchStats()
        } else {
          message.error(response.message || '删除通知失败')
        }
      } catch (error: any) {
        message.error('删除通知失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleBatchMarkRead = () => {
  const selectedIds = notifications.value.filter(n => n.isRead === 0).map(n => n.id!)
  if (selectedIds.length === 0) {
    message.warning('没有未读通知可以标记')
    return
  }
  Modal.confirm({
    title: '确认操作',
    content: `确定要将 ${selectedIds.length} 条未读通知标记为已读吗？`,
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      try {
        const response = await batchMarkAsRead(selectedIds)
        if (response.code === 20000) {
          message.success('批量标记已读成功')
          fetchNotifications()
          fetchStats()
        } else {
          message.error(response.message || '批量标记已读失败')
        }
      } catch (error: any) {
        message.error('批量标记已读失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleMarkAsRead = async (item: Notification) => {
  if (item.isRead === 1) return
  try {
    const response = await markAsRead(item.id!)
    if (response.code === 20000) {
      message.success('标记已读成功')
      fetchNotifications()
      fetchStats()
    } else {
      message.error(response.message || '标记已读失败')
    }
  } catch (error: any) {
    message.error('标记已读失败: ' + (error.message || '未知错误'))
  }
}

const handleViewDetail = async (item: Notification) => {
  try {
    const response = await getNotificationById(item.id!)
    if (response.code === 20000) {
      currentNotification.value = response.data as unknown as Notification
      detailVisible.value = true
      if (item.isRead === 0) {
        await markAsRead(item.id!)
        item.isRead = 1
      }
    }
  } catch (error: any) {
    message.error('获取通知详情失败: ' + (error.message || '未知错误'))
  }
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}

const getTypeText = (type: number | undefined) => {
  switch (type) {
    case 0: return '系统通知'
    case 1: return '订单提醒'
    case 2: return '优惠活动'
    default: return '-'
  }
}

const getIsReadText = (isRead: number | undefined) => {
  return isRead === 1 ? '已读' : '未读'
}

const getIsReadColor = (isRead: number | undefined) => {
  return isRead === 1 ? '#52c41a' : '#ff4d4f'
}
</script>

<template>
  <div class="admin-notifications">
    <div class="page-header">
      <h1>消息通知管理</h1>
    </div>

    <div class="stats-panel" v-if="stats">
      <div class="stat-card">
        <div class="stat-value">{{ stats.totalCount }}</div>
        <div class="stat-label">总通知数</div>
      </div>
      <div class="stat-card unread">
        <div class="stat-value">{{ stats.unreadCount }}</div>
        <div class="stat-label">未读</div>
      </div>
      <div class="stat-card read">
        <div class="stat-value">{{ stats.readCount }}</div>
        <div class="stat-label">已读</div>
      </div>
    </div>

    <div class="search-panel">
      <div class="search-row">
        <div class="search-item">
          <label>标题</label>
          <input
            type="text"
            v-model="searchTitle"
            placeholder="搜索通知标题..."
            @keyup.enter="handleSearch"
          />
        </div>
        <div class="search-item">
          <label>类型</label>
          <select v-model="searchType" @change="handleSearch">
            <option :value="undefined">全部</option>
            <option :value="0">系统通知</option>
            <option :value="1">订单提醒</option>
            <option :value="2">优惠活动</option>
          </select>
        </div>
        <div class="search-item">
          <label>状态</label>
          <select v-model="searchIsRead" @change="handleSearch">
            <option :value="undefined">全部</option>
            <option :value="0">未读</option>
            <option :value="1">已读</option>
          </select>
        </div>
      </div>
      <div class="search-actions">
        <button class="search-button" @click="handleSearch">搜索</button>
        <button class="reset-button" @click="handleReset">重置</button>
        <button class="batch-read-button" @click="handleBatchMarkRead">批量标记已读</button>
        <button class="create-button" @click="openCreateModal">创建通知</button>
      </div>
    </div>

    <div class="notifications-table">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>标题</th>
            <th>内容</th>
            <th>类型</th>
            <th>接收用户</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="notifications.length === 0">
            <td colspan="8" class="no-data">暂无通知数据</td>
          </tr>
          <tr v-for="item in notifications" :key="item.id">
            <td>{{ item.id }}</td>
            <td>
              <span
                class="notification-title"
                :class="{ unread: item.isRead === 0 }"
                @click="handleViewDetail(item)"
              >
                {{ item.title }}
              </span>
            </td>
            <td>
              <span class="notification-content">{{ item.content }}</span>
            </td>
            <td>{{ getTypeText(item.type) }}</td>
            <td>{{ item.userId || '-' }}</td>
            <td>
              <span
                class="status-badge"
                :style="{ backgroundColor: getIsReadColor(item.isRead) }"
              >
                {{ getIsReadText(item.isRead) }}
              </span>
            </td>
            <td>{{ formatDate(item.createTime) }}</td>
            <td class="action-buttons">
              <button
                class="action-btn view-btn"
                @click="handleViewDetail(item)"
              >
                详情
              </button>
              <button
                v-if="item.isRead === 0"
                class="action-btn read-btn"
                @click="handleMarkAsRead(item)"
              >
                标记已读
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
          @click="pagination.current = 1; fetchNotifications()"
        >
          首页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current === 1"
          @click="pagination.current--; fetchNotifications()"
        >
          上一页
        </button>
        <span class="page-current">
          第 {{ pagination.current }} / {{ Math.ceil(pagination.total / pagination.size) || 1 }} 页
        </span>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current++; fetchNotifications()"
        >
          下一页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current = Math.ceil(pagination.total / pagination.size); fetchNotifications()"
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
        <label>接收用户ID</label>
        <input
          type="number"
          v-model="formState.userId"
          placeholder="留空则发送给所有用户"
        />
      </div>
      <div class="form-item">
        <label>通知标题 <span class="required">*</span></label>
        <input
          type="text"
          v-model="formState.title"
          placeholder="请输入通知标题"
        />
      </div>
      <div class="form-item">
        <label>通知内容 <span class="required">*</span></label>
        <textarea
          v-model="formState.content"
          placeholder="请输入通知内容"
          rows="4"
        ></textarea>
      </div>
      <div class="form-item">
        <label>类型</label>
        <select v-model="formState.type">
          <option :value="0">系统通知</option>
          <option :value="1">订单提醒</option>
          <option :value="2">优惠活动</option>
        </select>
      </div>
    </Modal>

    <Modal
      v-model:open="detailVisible"
      title="通知详情"
      :footer="null"
      ok-text="确认"
      cancel-text="关闭"
    >
      <div class="detail-content" v-if="currentNotification">
        <div class="detail-item">
          <label>通知ID</label>
          <span>{{ currentNotification.id }}</span>
        </div>
        <div class="detail-item">
          <label>标题</label>
          <span>{{ currentNotification.title }}</span>
        </div>
        <div class="detail-item full-width">
          <label>内容</label>
          <span>{{ currentNotification.content }}</span>
        </div>
        <div class="detail-item">
          <label>类型</label>
          <span>{{ getTypeText(currentNotification.type) }}</span>
        </div>
        <div class="detail-item">
          <label>接收用户</label>
          <span>{{ currentNotification.userId || '所有用户' }}</span>
        </div>
        <div class="detail-item">
          <label>状态</label>
          <span
            class="status-badge"
            :style="{ backgroundColor: getIsReadColor(currentNotification.isRead) }"
          >
            {{ getIsReadText(currentNotification.isRead) }}
          </span>
        </div>
        <div class="detail-item">
          <label>创建时间</label>
          <span>{{ formatDate(currentNotification.createTime) }}</span>
        </div>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.admin-notifications {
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
  grid-template-columns: repeat(3, 1fr);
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

.stat-card.unread .stat-value {
  color: #ff4d4f;
}

.stat-card.read .stat-value {
  color: #52c41a;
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

.batch-read-button {
  padding: 8px 20px;
  background-color: #faad14;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.batch-read-button:hover {
  background-color: #ffc53d;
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

.notifications-table {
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

.notification-title {
  cursor: pointer;
  color: #333;
}

.notification-title.unread {
  font-weight: 600;
  color: #1890ff;
}

.notification-title:hover {
  text-decoration: underline;
}

.notification-content {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: inline-block;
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

.read-btn {
  background-color: #52c41a;
  color: white;
}

.read-btn:hover {
  background-color: #73d13d;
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

.form-item textarea {
  resize: vertical;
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
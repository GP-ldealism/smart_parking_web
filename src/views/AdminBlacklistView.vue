<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getBlacklistPage, addBlacklist, removeBlacklist, updateBlacklist, getBlacklistById, type Blacklist, type PageResult } from '../api/admin/adminBlacklist'
import { Modal, message } from 'ant-design-vue'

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
      formState.value = { ...response.data }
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
    if (editingId.value) {
      const response = await updateBlacklist(editingId.value, formState.value as Blacklist)
      if (response.code === 20000) {
        message.success('更新黑名单成功')
        modalVisible.value = false
        fetchBlacklists()
      } else {
        message.error(response.message || '更新黑名单失败')
      }
    } else {
      const response = await addBlacklist(formState.value as Blacklist)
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
</script>

<template>
  <div class="admin-blacklist">
    <div class="page-header">
      <h1>黑名单管理</h1>
    </div>

    <div class="search-panel">
      <div class="search-row">
        <div class="search-item">
          <label>车牌号</label>
          <input
            type="text"
            v-model="searchPlateNumber"
            placeholder="搜索车牌号..."
            @keyup.enter="handleSearch"
          />
        </div>
        <div class="search-item">
          <label>加入原因</label>
          <input
            type="text"
            v-model="searchReason"
            placeholder="搜索加入原因..."
            @keyup.enter="handleSearch"
          />
        </div>
      </div>
      <div class="search-actions">
        <button class="search-button" @click="handleSearch">搜索</button>
        <button class="reset-button" @click="handleReset">重置</button>
        <button class="create-button" @click="openCreateModal">添加黑名单</button>
      </div>
    </div>

    <div class="blacklist-table">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>车牌号</th>
            <th>加入原因</th>
            <th>过期时间</th>
            <th>添加时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="blacklists.length === 0">
            <td colspan="6" class="no-data">暂无黑名单数据</td>
          </tr>
          <tr v-for="item in blacklists" :key="item.id">
            <td>{{ item.id }}</td>
            <td>
              <span class="plate-number">{{ item.plateNumber }}</span>
            </td>
            <td :title="item.reason">
              {{ item.reason && item.reason.length > 20 ? item.reason.substring(0, 20) + '...' : item.reason || '-' }}
            </td>
            <td>
              <span :class="{ 'expired': isExpired(item.expireTime as unknown as string) }">
                {{ formatExpireDate(item.expireTime as unknown as string) }}
              </span>
            </td>
            <td>{{ formatDate(item.createTime as unknown as string) }}</td>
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
                移除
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
          @click="pagination.current = 1; fetchBlacklists()"
        >
          首页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current === 1"
          @click="pagination.current--; fetchBlacklists()"
        >
          上一页
        </button>
        <span class="page-current">
          第 {{ pagination.current }} / {{ Math.ceil(pagination.total / pagination.size) || 1 }} 页
        </span>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current++; fetchBlacklists()"
        >
          下一页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current = Math.ceil(pagination.total / pagination.size); fetchBlacklists()"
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
        <label>车牌号 <span class="required">*</span></label>
        <input
          type="text"
          v-model="formState.plateNumber"
          placeholder="请输入车牌号"
        />
      </div>
      <div class="form-item">
        <label>加入原因 <span class="required">*</span></label>
        <textarea
          v-model="formState.reason"
          placeholder="请输入加入黑名单的原因"
          rows="3"
        ></textarea>
      </div>
      <div class="form-item">
        <label>过期时间</label>
        <input
          type="datetime-local"
          v-model="formState.expireTime"
        />
        <span class="form-hint">留空表示永久有效</span>
      </div>
    </Modal>

    <Modal
      v-model:open="detailVisible"
      title="黑名单详情"
      :footer="null"
      ok-text="确认"
      cancel-text="关闭"
    >
      <div class="detail-content" v-if="currentBlacklist">
        <div class="detail-item">
          <label>黑名单ID</label>
          <span>{{ currentBlacklist.id }}</span>
        </div>
        <div class="detail-item">
          <label>车牌号</label>
          <span class="plate-number">{{ currentBlacklist.plateNumber }}</span>
        </div>
        <div class="detail-item">
          <label>过期时间</label>
          <span>{{ currentBlacklist.expireTime ? formatExpireDate(currentBlacklist.expireTime as unknown as string) : '永久有效' }}</span>
        </div>
        <div class="detail-item">
          <label>添加时间</label>
          <span>{{ formatDate(currentBlacklist.createTime as unknown as string) }}</span>
        </div>
        <div class="detail-item full-width">
          <label>加入原因</label>
          <span class="content-text">{{ currentBlacklist.reason }}</span>
        </div>
      </div>
    </Modal>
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
.search-item textarea {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  box-sizing: border-box;
}

.search-item input:focus,
.search-item textarea:focus {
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
  background-color: #ff4d4f;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.create-button:hover {
  background-color: #ff7875;
}

.blacklist-table {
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

.plate-number {
  font-weight: 600;
  color: #333;
}

.expired {
  color: #ff4d4f;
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
.form-item textarea,
.form-item select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  box-sizing: border-box;
}

.form-item input:focus,
.form-item textarea:focus {
  outline: none;
  border-color: #1890ff;
}

.form-hint {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: #999;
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
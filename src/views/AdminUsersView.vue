<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getUserPage, createUser, deleteUser, updateUserStatus, type User, type PageResult } from '../api/admin/adminUser'
import { Modal, message } from 'ant-design-vue'

const users = ref<User[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchUsername = ref('')
const loading = ref(false)

const modalVisible = ref(false)
const modalTitle = ref('创建用户')
const formState = ref<Partial<User>>({
  username: '',
  password: '',
  nickname: '',
  phone: '',
  role: 0,
  status: 1
})

onMounted(() => {
  fetchUsers()
})

const fetchUsers = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.current,
      size: pagination.value.size,
      username: searchUsername.value || undefined
    }
    const response = await getUserPage(params)
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      users.value = result.records || []
      pagination.value.total = result.total || 0
    }
  } catch (error: any) {
    message.error('获取用户列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.value.current = 1
  fetchUsers()
}

const handleTableChange = (pag: { current: number; pageSize: number }) => {
  pagination.value.current = pag.current
  pagination.value.size = pag.pageSize
  fetchUsers()
}

const openCreateModal = () => {
  modalTitle.value = '创建用户'
  formState.value = {
    username: '',
    password: '',
    nickname: '',
    phone: '',
    role: 0,
    status: 1
  }
  modalVisible.value = true
}

const handleCreateUser = async () => {
  if (!formState.value.username) {
    message.error('请输入用户名')
    return
  }

  try {
    const response = await createUser(formState.value as User)
    if (response.code === 20000) {
      message.success('创建用户成功')
      modalVisible.value = false
      fetchUsers()
    } else {
      message.error(response.message || '创建用户失败')
    }
  } catch (error: any) {
    message.error('创建用户失败: ' + (error.message || '未知错误'))
  }
}

const handleDeleteUser = (user: User) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除用户 "${user.nickname || user.username}" 吗？此操作不可恢复。`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await deleteUser(user.id!)
        if (response.code === 20000) {
          message.success('删除用户成功')
          fetchUsers()
        } else {
          message.error(response.message || '删除用户失败')
        }
      } catch (error: any) {
        message.error('删除用户失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleToggleStatus = (user: User) => {
  const newStatus = user.status === 1 ? 0 : 1
  const action = newStatus === 1 ? '启用' : '禁用'

  Modal.confirm({
    title: '确认操作',
    content: `确定要${action}用户 "${user.nickname || user.username}" 吗？`,
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      try {
        const response = await updateUserStatus(user.id!, newStatus)
        if (response.code === 20000) {
          message.success(`${action}用户成功`)
          fetchUsers()
        } else {
          message.error(response.message || `${action}用户失败`)
        }
      } catch (error: any) {
        message.error(`${action}用户失败: ` + (error.message || '未知错误'))
      }
    }
  })
}

const getRoleText = (role: number | undefined) => {
  return role === 1 ? '管理员' : '普通用户'
}

const getRoleColor = (role: number | undefined) => {
  return role === 1 ? '#722ed1' : '#1890ff'
}

const getStatusText = (status: number | undefined) => {
  return status === 1 ? '正常' : '已禁用'
}

const getStatusColor = (status: number | undefined) => {
  return status === 1 ? '#52c41a' : '#ff4d4f'
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}
</script>

<template>
  <div class="admin-users">
    <div class="page-header">
      <h1>用户管理</h1>
      <div class="header-actions">
        <div class="search-box">
          <input
            type="text"
            v-model="searchUsername"
            placeholder="搜索用户名..."
            class="search-input"
            @keyup.enter="handleSearch"
          />
          <button class="search-button" @click="handleSearch">搜索</button>
        </div>
        <button class="create-button" @click="openCreateModal">创建用户</button>
      </div>
    </div>

    <div class="users-table">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>用户名</th>
            <th>昵称</th>
            <th>手机号</th>
            <th>角色</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="users.length === 0">
            <td colspan="8" class="no-data">暂无用户数据</td>
          </tr>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.id }}</td>
            <td>{{ user.username }}</td>
            <td>{{ user.nickname || '-' }}</td>
            <td>{{ user.phone || '-' }}</td>
            <td>
              <span
                class="role-badge"
                :style="{ backgroundColor: getRoleColor(user.role) }"
              >
                {{ getRoleText(user.role) }}
              </span>
            </td>
            <td>
              <span
                class="status-badge"
                :style="{ backgroundColor: getStatusColor(user.status) }"
              >
                {{ getStatusText(user.status) }}
              </span>
            </td>
            <td>{{ formatDate(user.createTime as unknown as string) }}</td>
            <td class="action-buttons">
              <button
                class="action-btn toggle-btn"
                @click="handleToggleStatus(user)"
                :title="user.status === 1 ? '禁用' : '启用'"
              >
                {{ user.status === 1 ? '禁用' : '启用' }}
              </button>
              <button
                class="action-btn delete-btn"
                @click="handleDeleteUser(user)"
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
          @click="pagination.current = 1; fetchUsers()"
        >
          首页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current === 1"
          @click="pagination.current--; fetchUsers()"
        >
          上一页
        </button>
        <span class="page-current">
          第 {{ pagination.current }} / {{ Math.ceil(pagination.total / pagination.size) }} 页
        </span>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current++; fetchUsers()"
        >
          下一页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current = Math.ceil(pagination.total / pagination.size); fetchUsers()"
        >
          末页
        </button>
      </div>
    </div>

    <Modal
      v-model:open="modalVisible"
      :title="modalTitle"
      @ok="handleCreateUser"
      ok-text="确认"
      cancel-text="取消"
    >
      <div class="form-item">
        <label>用户名 <span class="required">*</span></label>
        <input
          type="text"
          v-model="formState.username"
          placeholder="请输入用户名"
        />
      </div>
      <div class="form-item">
        <label>密码</label>
        <input
          type="password"
          v-model="formState.password"
          placeholder="请输入密码（留空使用默认密码12345678）"
        />
      </div>
      <div class="form-item">
        <label>昵称</label>
        <input
          type="text"
          v-model="formState.nickname"
          placeholder="请输入昵称"
        />
      </div>
      <div class="form-item">
        <label>手机号</label>
        <input
          type="text"
          v-model="formState.phone"
          placeholder="请输入手机号"
        />
      </div>
      <div class="form-item">
        <label>角色</label>
        <select v-model="formState.role">
          <option :value="0">普通用户</option>
          <option :value="1">管理员</option>
        </select>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.admin-users {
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

.header-actions {
  display: flex;
  gap: 15px;
  align-items: center;
}

.search-box {
  display: flex;
  gap: 10px;
}

.search-input {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  width: 200px;
}

.search-input:focus {
  outline: none;
  border-color: #1890ff;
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

.users-table {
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

.role-badge,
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

.toggle-btn {
  background-color: #1890ff;
  color: white;
}

.toggle-btn:hover {
  background-color: #40a9ff;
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
.form-item select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  box-sizing: border-box;
}

.form-item input:focus,
.form-item select:focus {
  outline: none;
  border-color: #1890ff;
}
</style>
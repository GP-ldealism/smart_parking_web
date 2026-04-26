<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getUserPage, createUser, deleteUser, updateUserStatus, type User, type PageResult } from '../../api/admin/adminUser'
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
  return role === 1 ? 'purple' : 'blue'
}

const getStatusText = (status: number | undefined) => {
  return status === 1 ? '正常' : '已禁用'
}

const getStatusColor = (status: number | undefined) => {
  return status === 1 ? 'success' : 'error'
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
    key: 'id'
  },
  {
    title: '用户名',
    dataIndex: 'username',
    key: 'username'
  },
  {
    title: '昵称',
    dataIndex: 'nickname',
    key: 'nickname'
  },
  {
    title: '手机号',
    dataIndex: 'phone',
    key: 'phone'
  },
  {
    title: '角色',
    dataIndex: 'role',
    key: 'role'
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status'
  },
  {
    title: '创建时间',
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
  <div class="admin-users">
    <div class="page-header">
      <h1>用户管理</h1>
      <div class="header-actions">
        <a-input-search
          v-model:value="searchUsername"
          placeholder="搜索用户名..."
          style="width: 200px"
          @search="handleSearch"
          @keyup.enter="handleSearch"
        />
        <a-button type="primary" @click="openCreateModal">创建用户</a-button>
      </div>
    </div>

    <a-table
      :columns="columns"
      :data-source="users"
      :loading="loading"
      :pagination="paginationConfig"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'role'">
          <a-tag :color="getRoleColor(record.role)">
            {{ getRoleText(record.role) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="getStatusColor(record.status)">
            {{ getStatusText(record.status) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'createTime'">
          {{ formatDate(record.createTime as unknown as string) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button
              type="link"
              @click="handleToggleStatus(record)"
            >
              {{ record.status === 1 ? '禁用' : '启用' }}
            </a-button>
            <a-button
              type="link"
              danger
              @click="handleDeleteUser(record)"
            >
              删除
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal
      v-model:open="modalVisible"
      :title="modalTitle"
      @ok="handleCreateUser"
      ok-text="确认"
      cancel-text="取消"
    >
      <a-form layout="vertical">
        <a-form-item label="用户名" required>
          <a-input
            v-model:value="formState.username"
            placeholder="请输入用户名"
          />
        </a-form-item>
        <a-form-item label="密码">
          <a-input-password
            v-model:value="formState.password"
            placeholder="请输入密码（留空使用默认密码12345678）"
          />
        </a-form-item>
        <a-form-item label="昵称">
          <a-input
            v-model:value="formState.nickname"
            placeholder="请输入昵称"
          />
        </a-form-item>
        <a-form-item label="手机号">
          <a-input
            v-model:value="formState.phone"
            placeholder="请输入手机号"
          />
        </a-form-item>
        <a-form-item label="角色">
          <a-select v-model:value="formState.role">
            <a-select-option :value="0">普通用户</a-select-option>
            <a-select-option :value="1">管理员</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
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
</style>
<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import {
  getPlatePage,
  createPlate,
  deletePlate,
  updatePlateStatus,
  updatePlate,
  setDefaultPlate,
  batchDeletePlates,
  type UserPlate,
  type PageResult
} from '../../api/admin/adminPlate'
import { Modal, message } from 'ant-design-vue'

const plates = ref<UserPlate[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchKeyword = ref('')
const searchUserId = ref<number | undefined>()
const searchStatus = ref<number | undefined>()
const searchIsDefault = ref<number | undefined>()
const loading = ref(false)

const modalVisible = ref(false)
const modalTitle = ref('创建车牌')
const editingId = ref<number | null>(null)
const formState = ref<Partial<UserPlate>>({
  userId: undefined,
  plateNumber: '',
  isDefault: 0,
  status: 1
})

const selectedIds = ref<number[]>([])

onMounted(() => {
  fetchPlates()
})

const fetchPlates = async () => {
  loading.value = true
  try {
    const params = {
      current: pagination.value.current,
      size: pagination.value.size,
      plateNumber: searchKeyword.value || undefined,
      userId: searchUserId.value,
      status: searchStatus.value,
      isDefault: searchIsDefault.value
    }
    const response = await getPlatePage(params)
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      plates.value = result.records || []
      pagination.value.total = result.total || 0
    }
  } catch (error: any) {
    message.error('获取车牌列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.value.current = 1
  fetchPlates()
}

const handleTableChange = (pag: { current: number; pageSize: number }) => {
  pagination.value.current = pag.current
  pagination.value.size = pag.pageSize
  fetchPlates()
}

const openCreateModal = () => {
  modalTitle.value = '创建车牌'
  editingId.value = null
  formState.value = {
    userId: undefined,
    plateNumber: '',
    isDefault: 0,
    status: 1
  }
  modalVisible.value = true
}

const openEditModal = (plate: UserPlate) => {
  modalTitle.value = '编辑车牌'
  editingId.value = plate.id!
  formState.value = { ...plate }
  modalVisible.value = true
}

const handleSubmit = async () => {
  if (!formState.value.plateNumber) {
    message.error('请输入车牌号')
    return
  }

  try {
    if (editingId.value) {
      const response = await updatePlate(editingId.value, formState.value as UserPlate)
      if (response.code === 20000) {
        message.success('更新车牌成功')
        modalVisible.value = false
        fetchPlates()
      } else {
        message.error(response.message || '更新车牌失败')
      }
    } else {
      const response = await createPlate(formState.value as UserPlate)
      if (response.code === 20000) {
        message.success('创建车牌成功')
        modalVisible.value = false
        fetchPlates()
      } else {
        message.error(response.message || '创建车牌失败')
      }
    }
  } catch (error: any) {
    message.error((editingId.value ? '更新' : '创建') + '车牌失败: ' + (error.message || '未知错误'))
  }
}

const handleDelete = (plate: UserPlate) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除车牌 "${plate.plateNumber}" 吗？此操作不可恢复。`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await deletePlate(plate.id!)
        if (response.code === 20000) {
          message.success('删除车牌成功')
          fetchPlates()
        } else {
          message.error(response.message || '删除车牌失败')
        }
      } catch (error: any) {
        message.error('删除车牌失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleToggleStatus = (plate: UserPlate) => {
  const newStatus = plate.status === 1 ? 0 : 1
  const action = newStatus === 1 ? '启用' : '禁用'

  Modal.confirm({
    title: '确认操作',
    content: `确定要${action}车牌 "${plate.plateNumber}" 吗？`,
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      try {
        const response = await updatePlateStatus(plate.id!, newStatus)
        if (response.code === 20000) {
          message.success(`${action}车牌成功`)
          fetchPlates()
        } else {
          message.error(response.message || `${action}车牌失败`)
        }
      } catch (error: any) {
        message.error(`${action}车牌失败: ` + (error.message || '未知错误'))
      }
    }
  })
}

const handleSetDefault = (plate: UserPlate) => {
  Modal.confirm({
    title: '确认操作',
    content: `确定要将 "${plate.plateNumber}" 设为默认车牌吗？`,
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      try {
        const response = await setDefaultPlate(plate.id!)
        if (response.code === 20000) {
          message.success('设置默认车牌成功')
          fetchPlates()
        } else {
          message.error(response.message || '设置默认车牌失败')
        }
      } catch (error: any) {
        message.error('设置默认车牌失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleBatchDelete = () => {
  if (selectedIds.value.length === 0) {
    message.warning('请选择要删除的车牌')
    return
  }

  Modal.confirm({
    title: '确认批量删除',
    content: `确定要删除选中的 ${selectedIds.value.length} 个车牌吗？此操作不可恢复。`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await batchDeletePlates(selectedIds.value)
        if (response.code === 20000) {
          message.success('批量删除成功')
          selectedIds.value = []
          fetchPlates()
        } else {
          message.error(response.message || '批量删除失败')
        }
      } catch (error: any) {
        message.error('批量删除失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const getStatusText = (status: number | undefined) => {
  return status === 1 ? '正常' : '禁用'
}

const getStatusColor = (status: number | undefined) => {
  return status === 1 ? 'success' : 'error'
}

const getIsDefaultText = (isDefault: number | undefined) => {
  return isDefault === 1 ? '是' : '否'
}

const getIsDefaultColor = (isDefault: number | undefined) => {
  return isDefault === 1 ? 'processing' : 'default'
}

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
    key: 'id',
    width: 80
  },
  {
    title: '用户ID',
    dataIndex: 'userId',
    key: 'userId',
    width: 100
  },
  {
    title: '车牌号',
    dataIndex: 'plateNumber',
    key: 'plateNumber'
  },
  {
    title: '是否默认',
    dataIndex: 'isDefault',
    key: 'isDefault',
    width: 100
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 100
  },
  {
    title: '创建时间',
    dataIndex: 'createTime',
    key: 'createTime',
    width: 180
  },
  {
    title: '操作',
    key: 'action',
    width: 280,
    fixed: 'right'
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
  <div class="admin-plates">
    <div class="page-header">
      <h1>车牌管理</h1>
      <div class="header-actions">
        <a-input
          v-model:value="searchKeyword"
          placeholder="搜索车牌号..."
          style="width: 150px"
          @keyup.enter="handleSearch"
        />
        <a-input-number
          v-model:value="searchUserId"
          placeholder="用户ID"
          style="width: 120px"
          :min="1"
        />
        <a-select
          v-model:value="searchStatus"
          placeholder="状态"
          style="width: 100px"
          allow-clear
        >
          <a-select-option :value="1">正常</a-select-option>
          <a-select-option :value="0">禁用</a-select-option>
        </a-select>
        <a-select
          v-model:value="searchIsDefault"
          placeholder="是否默认"
          style="width: 120px"
          allow-clear
        >
          <a-select-option :value="1">是</a-select-option>
          <a-select-option :value="0">否</a-select-option>
        </a-select>
        <a-button @click="handleSearch">搜索</a-button>
        <a-button type="primary" @click="openCreateModal">创建车牌</a-button>
        <a-button danger :disabled="selectedIds.length === 0" @click="handleBatchDelete">
          批量删除
        </a-button>
      </div>
    </div>

    <a-table
      :columns="columns"
      :data-source="plates"
      :loading="loading"
      :pagination="paginationConfig"
      row-key="id"
      :row-selection="{
        selectedRowKeys: selectedIds,
        onChange: (keys) => selectedIds = keys
      }"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'isDefault'">
          <a-tag :color="getIsDefaultColor(record.isDefault)">
            {{ getIsDefaultText(record.isDefault) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="getStatusColor(record.status)">
            {{ getStatusText(record.status) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'createTime'">
          {{ record.createTime ? new Date(record.createTime).toLocaleString('zh-CN') : '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
            <a-button type="link" @click="openEditModal(record)">编辑</a-button>
            <a-button type="link" @click="handleToggleStatus(record)">
              {{ record.status === 1 ? '禁用' : '启用' }}
            </a-button>
            <a-button
              type="link"
              :disabled="record.isDefault === 1"
              @click="handleSetDefault(record)"
            >
              设为默认
            </a-button>
            <a-button type="link" danger @click="handleDelete(record)">删除</a-button>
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
        <a-form-item label="用户ID">
          <a-input-number
            v-model:value="formState.userId"
            placeholder="请输入用户ID"
            :min="1"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="车牌号" required>
          <a-input
            v-model:value="formState.plateNumber"
            placeholder="请输入车牌号"
          />
        </a-form-item>
        <a-form-item label="是否默认">
          <a-select v-model:value="formState.isDefault">
            <a-select-option :value="0">否</a-select-option>
            <a-select-option :value="1">是</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model:value="formState.status">
            <a-select-option :value="1">正常</a-select-option>
            <a-select-option :value="0">禁用</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.admin-plates {
  max-width: 1600px;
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
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
</style>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { getParkingLotPage,
   createParkingLot,
    deleteParkingLot,
     updateParkingLotStatus,
      updateParkingLot, type ParkingLot, type PageResult } from '../../api/admin/adminParking'
import * as parkingSpaceApi from '../../api/parkingSpace'
import { Modal, message } from 'ant-design-vue'
import type { ParkingSpace } from '../../api/parkingSpace'

const parkingLots = ref<ParkingLot[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchName = ref('')
const loading = ref(false)

// 车位管理相关
const spaceModalVisible = ref(false)
const selectedParkingLot = ref<ParkingLot | null>(null)
const spaces = ref<ParkingSpace[]>([])
const spacesLoading = ref(false)
const editingSpace = ref<ParkingSpace | null>(null)
const spaceFormVisible = ref(false)
const selectedSpaceIds = ref<number[]>([])
const spaceSearchKeyword = ref('')
const spacePagination = ref({
  current: 1,
  pageSize: 10,
  total: 0
})

const modalVisible = ref(false)
const modalTitle = ref('创建停车场')
const editingId = ref<number | null>(null)
const formState = ref<Partial<ParkingLot>>({
  name: '',
  address: '',
  longitude: 0,
  latitude: 0,
  totalSpace: 0,
  rate: 0,
  openTime: '',
  status: 1
})

onMounted(() => {
  fetchParkingLots()
})

const fetchParkingLots = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.current,
      size: pagination.value.size,
      name: searchName.value || undefined
    }
    const response = await getParkingLotPage(params)
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      parkingLots.value = result.records || []
      pagination.value.total = result.total || 0
    }
  } catch (error: any) {
    message.error('获取停车场列表失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.value.current = 1
  fetchParkingLots()
}

const handleTableChange = (pag: { current: number; pageSize: number }) => {
  pagination.value.current = pag.current
  pagination.value.size = pag.pageSize
  fetchParkingLots()
}

const openCreateModal = () => {
  modalTitle.value = '创建停车场'
  editingId.value = null
  formState.value = {
    name: '',
    address: '',
    longitude: 116.4,
    latitude: 39.9,
    totalSpace: 100,
    rate: 5,
    openTime: '00:00-24:00',
    status: 1
  }
  modalVisible.value = true
}

const openEditModal = (lot: ParkingLot) => {
  modalTitle.value = '编辑停车场'
  editingId.value = lot.id!
  formState.value = { ...lot }
  modalVisible.value = true
}

const handleSubmit = async () => {
  if (!formState.value.name) {
    message.error('请输入停车场名称')
    return
  }
  if (!formState.value.address) {
    message.error('请输入停车场地址')
    return
  }
  if (!formState.value.totalSpace || formState.value.totalSpace <= 0) {
    message.error('请输入有效的总车位数量')
    return
  }
  if (!formState.value.rate || formState.value.rate < 0) {
    message.error('请输入有效的费率')
    return
  }

  try {
    if (editingId.value) {
      const response = await updateParkingLot(editingId.value, formState.value as ParkingLot)
      if (response.code === 20000) {
        message.success('更新停车场成功')
        modalVisible.value = false
        fetchParkingLots()
      } else {
        message.error(response.message || '更新停车场失败')
      }
    } else {
      const response = await createParkingLot(formState.value as ParkingLot)
      if (response.code === 20000) {
        message.success('创建停车场成功')
        modalVisible.value = false
        fetchParkingLots()
      } else {
        message.error(response.message || '创建停车场失败')
      }
    }
  } catch (error: any) {
    message.error((editingId.value ? '更新' : '创建') + '停车场失败: ' + (error.message || '未知错误'))
  }
}

const handleDelete = (lot: ParkingLot) => {
  Modal.confirm({
    title: '确认删除',
    content: `确定要删除停车场 "${lot.name}" 吗？此操作不可恢复。`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await deleteParkingLot(lot.id!)
        if (response.code === 20000) {
          message.success('删除停车场成功')
          fetchParkingLots()
        } else {
          message.error(response.message || '删除停车场失败')
        }
      } catch (error: any) {
        message.error('删除停车场失败: ' + (error.message || '未知错误'))
      }
    }
  })
}

const handleToggleStatus = (lot: ParkingLot) => {
  const newStatus = lot.status === 1 ? 0 : 1
  const action = newStatus === 1 ? '启用' : '关闭'

  Modal.confirm({
    title: '确认操作',
    content: `确定要${action}停车场 "${lot.name}" 吗？`,
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      try {
        const response = await updateParkingLotStatus(lot.id!, newStatus)
        if (response.code === 20000) {
          message.success(`${action}停车场成功`)
          fetchParkingLots()
        } else {
          message.error(response.message || `${action}停车场失败`)
        }
      } catch (error: any) {
        message.error(`${action}停车场失败: ` + (error.message || '未知错误'))
      }
    }
  })
}

const getStatusText = (status: number | undefined) => {
  return status === 1 ? '正常' : '已关闭'
}

const getStatusColor = (status: number | undefined) => {
  return status === 1 ? 'success' : 'error'
}

const formatRate = (rate: number | undefined) => {
  return rate ? rate.toFixed(2) + '元/小时' : '-'
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}

// 车位管理相关函数
const handleViewSpaces = async (lot: ParkingLot) => {
  selectedParkingLot.value = lot
  spaceModalVisible.value = true
  await fetchSpaces(lot.id!)
}

// 获取车位列表
const fetchSpaces = async (parkingLotId: number) => {
  spacesLoading.value = true
  try {
    const response = await parkingSpaceApi.getSpacesByLotId(parkingLotId, {
      current: spacePagination.value.current,
      size: spacePagination.value.pageSize,
      spaceNo: spaceSearchKeyword.value || undefined
    })
    if (response.code === 20000) {
      const result = response.data as unknown as PageResult
      spaces.value = result.records || []
      spacePagination.value.total = result.total || 0
    } else {
      message.error(response.message || '获取车位列表失败')
    }
  } catch (error) {
    message.error('获取车位列表失败')
  } finally {
    spacesLoading.value = false
  }
}

const handleAddSpace = () => {
  editingSpace.value = {
    parkingLotId: selectedParkingLot.value!.id!,
    spaceNo: '',
    type: 0,
    status: 1
  }
  spaceFormVisible.value = true
}

const handleEditSpace = (space: ParkingSpace) => {
  editingSpace.value = { ...space }
  spaceFormVisible.value = true
}

const handleSaveSpace = async () => {
  if (!editingSpace.value?.spaceNo) {
    message.error('请输入车位编号')
    return
  }

  try {
    let response
    if (editingSpace.value.id) {
      response = await parkingSpaceApi.updateSpace(editingSpace.value.id, editingSpace.value)
    } else {
      response = await parkingSpaceApi.createSpace(editingSpace.value)
    }

    if (response.code === 20000) {
      message.success(editingSpace.value.id ? '更新成功' : '创建成功')
      spaceFormVisible.value = false
      await fetchSpaces(selectedParkingLot.value!.id!)
    } else {
      message.error(response.message || '操作失败')
    }
  } catch (error) {
    message.error('操作失败')
  }
}

const handleDeleteSpace = async (id: number) => {
  Modal.confirm({
    title: '确认删除',
    content: '确定要删除该车位吗？',
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await parkingSpaceApi.deleteSpace(id)
        if (response.code === 20000) {
          message.success('删除成功')
          await fetchSpaces(selectedParkingLot.value!.id!)
        } else {
          message.error(response.message || '删除失败')
        }
      } catch (error) {
        message.error('删除失败')
      }
    }
  })
}

const handleBatchDeleteSpaces = async () => {
  if (selectedSpaceIds.value.length === 0) {
    message.warning('请选择要删除的车位')
    return
  }

  Modal.confirm({
    title: '确认批量删除',
    content: `确定要删除选中的 ${selectedSpaceIds.value.length} 个车位吗？`,
    okText: '确认',
    cancelText: '取消',
    okType: 'danger',
    onOk: async () => {
      try {
        const response = await parkingSpaceApi.batchDeleteSpaces(selectedSpaceIds.value)
        if (response.code === 20000) {
          message.success('批量删除成功')
          selectedSpaceIds.value = []
          await fetchSpaces(selectedParkingLot.value!.id!)
        } else {
          message.error(response.message || '批量删除失败')
        }
      } catch (error) {
        message.error('批量删除失败')
      }
    }
  })
}

const handleToggleSpaceStatus = async (space: ParkingSpace) => {
  const newStatus = space.status === 1 ? 0 : 1
  try {
    const response = await parkingSpaceApi.updateSpaceStatus(space.id!, newStatus)
    if (response.code === 20000) {
      message.success('状态更新成功')
      space.status = newStatus
    } else {
      message.error(response.message || '状态更新失败')
    }
  } catch (error) {
    message.error('状态更新失败')
  }
}

const getSpaceTypeText = (type: number) => {
  const typeMap = { 0: '普通', 1: '新能源', 2: 'VIP' }
  return typeMap[type as keyof typeof typeMap] || '未知'
}

const getSpaceStatusText = (status: number) => {
  return status === 1 ? '空闲' : '占用'
}

const getSpaceStatusColor = (status: number) => {
  return status === 1 ? 'success' : 'error'
}

// 搜索车位
const handleSearchSpaces = async () => {
  spacePagination.value.current = 1
  if (selectedParkingLot.value) {
    await fetchSpaces(selectedParkingLot.value.id!)
  }
}

// 车位分页变更
const handleSpacePageChange = (page: number, pageSize: number) => {
  spacePagination.value.current = page
  spacePagination.value.pageSize = pageSize
  if (selectedParkingLot.value) {
    fetchSpaces(selectedParkingLot.value.id!)
  }
}

// 监听搜索关键词变化
watch(spaceSearchKeyword, () => {
  handleSearchSpaces()
})

const spaceColumns = [
  {
    title: '车位编号',
    dataIndex: 'spaceNo',
    key: 'spaceNo'
  },
  {
    title: '车位类型',
    dataIndex: 'type',
    key: 'type'
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status'
  },
  {
    title: '操作',
    key: 'action',
    width: 200
  }
]

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
    key: 'id'
  },
  {
    title: '名称',
    dataIndex: 'name',
    key: 'name'
  },
  {
    title: '地址',
    dataIndex: 'address',
    key: 'address'
  },
  {
    title: '总车位',
    dataIndex: 'totalSpace',
    key: 'totalSpace'
  },
  {
    title: '空闲车位',
    dataIndex: 'freeSpace',
    key: 'freeSpace'
  },
  {
    title: '费率',
    dataIndex: 'rate',
    key: 'rate'
  },
  {
    title: '开放时间',
    dataIndex: 'openTime',
    key: 'openTime'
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
  <div class="admin-parking-lots">
    <div class="page-header">
      <h1>停车场管理</h1>
      <div class="header-actions">
        <a-input-search
          v-model:value="searchName"
          placeholder="搜索停车场名称..."
          style="width: 200px"
          @search="handleSearch"
          @keyup.enter="handleSearch"
        />
        <a-button type="primary" @click="openCreateModal">创建停车场</a-button>
      </div>
    </div>

    <a-table
      :columns="columns"
      :data-source="parkingLots"
      :loading="loading"
      :pagination="paginationConfig"
      row-key="id"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'name'">
          <a @click="handleViewSpaces(record)">
            {{ record.name }}
          </a>
        </template>
        <template v-else-if="column.key === 'rate'">
          {{ formatRate(record.rate) }}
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
              @click="openEditModal(record)"
            >
              编辑
            </a-button>
            <a-button
              type="link"
              @click="handleToggleStatus(record)"
            >
              {{ record.status === 1 ? '关闭' : '启用' }}
            </a-button>
            <a-button
              type="link"
              danger
              @click="handleDelete(record)"
            >
              删除
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <!-- 车位管理弹框 -->
    <a-modal
      v-model:open="spaceModalVisible"
      :title="`${selectedParkingLot?.name || ''} - 车位管理`"
      width="900px"
      :footer="null"
    >
      <div class="space-modal-content">
        <div class="space-modal-header">
          <a-input-search
            v-model:value="spaceSearchKeyword"
            placeholder="搜索车位编号..."
            style="width: 200px"
            allow-clear
          />
          <a-button type="primary" @click="handleAddSpace">新增车位</a-button>
          <a-button 
            danger 
            :disabled="selectedSpaceIds.length === 0"
            @click="handleBatchDeleteSpaces"
          >
            批量删除
          </a-button>
        </div>

        <a-table
          :columns="spaceColumns"
          :data-source="spaces"
          :loading="spacesLoading"
          row-key="id"
          :row-selection="{
            selectedRowKeys: selectedSpaceIds,
            onChange: (keys) => selectedSpaceIds = keys
          }"
          :pagination="{
            current: spacePagination.current,
            pageSize: spacePagination.pageSize,
            total: spacePagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => handleSpacePageChange(page, pageSize)
          }"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'type'">
              <a-tag>{{ getSpaceTypeText(record.type) }}</a-tag>
            </template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="getSpaceStatusColor(record.status)">
                {{ getSpaceStatusText(record.status) }}
              </a-tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-button type="link" @click="handleEditSpace(record)">编辑</a-button>
              <a-divider type="vertical" />
              <a-button type="link" danger @click="handleDeleteSpace(record.id)">删除</a-button>
              <a-divider type="vertical" />
              <a-button type="link" @click="handleToggleSpaceStatus(record)">
                {{ record.status === 1 ? '设为占用' : '设为空闲' }}
              </a-button>
            </template>
          </template>
        </a-table>
      </div>
    </a-modal>

    <!-- 车位表单弹框 -->
    <a-modal
      v-model:open="spaceFormVisible"
      :title="editingSpace?.id ? '编辑车位' : '新增车位'"
      @ok="handleSaveSpace"
    >
      <a-form :model="editingSpace" layout="vertical">
        <a-form-item label="车位编号" required>
          <a-input v-model:value="editingSpace!.spaceNo" placeholder="请输入车位编号" />
        </a-form-item>
        <a-form-item label="车位类型">
          <a-select v-model:value="editingSpace!.type">
            <a-select-option :value="0">普通</a-select-option>
            <a-select-option :value="1">新能源</a-select-option>
            <a-select-option :value="2">VIP</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="车位状态">
          <a-select v-model:value="editingSpace!.status">
            <a-select-option :value="1">空闲</a-select-option>
            <a-select-option :value="0">占用</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal
      v-model:open="modalVisible"
      :title="modalTitle"
      @ok="handleSubmit"
      ok-text="确认"
      cancel-text="取消"
    >
      <a-form layout="vertical">
        <a-form-item label="停车场名称" required>
          <a-input
            v-model:value="formState.name"
            placeholder="请输入停车场名称"
          />
        </a-form-item>
        <a-form-item label="地址" required>
          <a-input
            v-model:value="formState.address"
            placeholder="请输入停车场地址"
          />
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="经度">
              <a-input-number
                v-model:value="formState.longitude"
                placeholder="经度"
                :precision="6"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="纬度">
              <a-input-number
                v-model:value="formState.latitude"
                placeholder="纬度"
                :precision="6"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="总车位" required>
              <a-input-number
                v-model:value="formState.totalSpace"
                placeholder="总车位数量"
                :min="1"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="费率(元/小时)" required>
              <a-input-number
                v-model:value="formState.rate"
                placeholder="每小时费用"
                :min="0"
                :precision="2"
                style="width: 100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="开放时间">
          <a-input
            v-model:value="formState.openTime"
            placeholder="例如: 00:00-24:00"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.admin-parking-lots {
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
  gap: 15px;
  align-items: center;
}

.space-modal-content {
  padding: 16px 0;
}

.space-modal-header {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}
</style>
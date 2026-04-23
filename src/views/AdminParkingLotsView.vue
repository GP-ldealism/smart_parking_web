<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getParkingLotPage, createParkingLot, deleteParkingLot, updateParkingLotStatus, updateParkingLot, type ParkingLot, type PageResult } from '../api/admin/adminParking'
import { Modal, message } from 'ant-design-vue'

const parkingLots = ref<ParkingLot[]>([])
const pagination = ref({
  current: 1,
  size: 10,
  total: 0
})
const searchName = ref('')
const loading = ref(false)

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
  return status === 1 ? '#52c41a' : '#ff4d4f'
}

const formatRate = (rate: number | undefined) => {
  return rate ? rate.toFixed(2) + '元/小时' : '-'
}

const formatDate = (date: string | undefined) => {
  return date ? new Date(date).toLocaleString('zh-CN') : '-'
}
</script>

<template>
  <div class="admin-parking-lots">
    <div class="page-header">
      <h1>停车场管理</h1>
      <div class="header-actions">
        <div class="search-box">
          <input
            type="text"
            v-model="searchName"
            placeholder="搜索停车场名称..."
            class="search-input"
            @keyup.enter="handleSearch"
          />
          <button class="search-button" @click="handleSearch">搜索</button>
        </div>
        <button class="create-button" @click="openCreateModal">创建停车场</button>
      </div>
    </div>

    <div class="parking-lots-table">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>名称</th>
            <th>地址</th>
            <th>总车位</th>
            <th>空闲车位</th>
            <th>费率</th>
            <th>开放时间</th>
            <th>状态</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="parkingLots.length === 0">
            <td colspan="10" class="no-data">暂无停车场数据</td>
          </tr>
          <tr v-for="lot in parkingLots" :key="lot.id">
            <td>{{ lot.id }}</td>
            <td>{{ lot.name }}</td>
            <td>{{ lot.address }}</td>
            <td>{{ lot.totalSpace }}</td>
            <td>{{ lot.freeSpace ?? '-' }}</td>
            <td>{{ formatRate(lot.rate) }}</td>
            <td>{{ lot.openTime || '-' }}</td>
            <td>
              <span
                class="status-badge"
                :style="{ backgroundColor: getStatusColor(lot.status) }"
              >
                {{ getStatusText(lot.status) }}
              </span>
            </td>
            <td>{{ formatDate(lot.createTime as unknown as string) }}</td>
            <td class="action-buttons">
              <button
                class="action-btn edit-btn"
                @click="openEditModal(lot)"
              >
                编辑
              </button>
              <button
                class="action-btn toggle-btn"
                @click="handleToggleStatus(lot)"
              >
                {{ lot.status === 1 ? '关闭' : '启用' }}
              </button>
              <button
                class="action-btn delete-btn"
                @click="handleDelete(lot)"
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
          @click="pagination.current = 1; fetchParkingLots()"
        >
          首页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current === 1"
          @click="pagination.current--; fetchParkingLots()"
        >
          上一页
        </button>
        <span class="page-current">
          第 {{ pagination.current }} / {{ Math.ceil(pagination.total / pagination.size) || 1 }} 页
        </span>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current++; fetchParkingLots()"
        >
          下一页
        </button>
        <button
          class="page-btn"
          :disabled="pagination.current >= Math.ceil(pagination.total / pagination.size)"
          @click="pagination.current = Math.ceil(pagination.total / pagination.size); fetchParkingLots()"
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
        <label>停车场名称 <span class="required">*</span></label>
        <input
          type="text"
          v-model="formState.name"
          placeholder="请输入停车场名称"
        />
      </div>
      <div class="form-item">
        <label>地址 <span class="required">*</span></label>
        <input
          type="text"
          v-model="formState.address"
          placeholder="请输入停车场地址"
        />
      </div>
      <div class="form-row">
        <div class="form-item">
          <label>经度</label>
          <input
            type="number"
            v-model="formState.longitude"
            placeholder="经度"
            step="0.000001"
          />
        </div>
        <div class="form-item">
          <label>纬度</label>
          <input
            type="number"
            v-model="formState.latitude"
            placeholder="纬度"
            step="0.000001"
          />
        </div>
      </div>
      <div class="form-row">
        <div class="form-item">
          <label>总车位 <span class="required">*</span></label>
          <input
            type="number"
            v-model="formState.totalSpace"
            placeholder="总车位数量"
            min="1"
          />
        </div>
        <div class="form-item">
          <label>费率(元/小时) <span class="required">*</span></label>
          <input
            type="number"
            v-model="formState.rate"
            placeholder="每小时费用"
            min="0"
            step="0.01"
          />
        </div>
      </div>
      <div class="form-item">
        <label>开放时间</label>
        <input
          type="text"
          v-model="formState.openTime"
          placeholder="例如: 00:00-24:00"
        />
      </div>
    </Modal>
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

.parking-lots-table {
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

.edit-btn {
  background-color: #1890ff;
  color: white;
}

.edit-btn:hover {
  background-color: #40a9ff;
}

.toggle-btn {
  background-color: #faad14;
  color: white;
}

.toggle-btn:hover {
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

.form-row {
  display: flex;
  gap: 16px;
}

.form-row .form-item {
  flex: 1;
}
</style>
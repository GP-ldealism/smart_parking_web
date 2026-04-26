<template>
  <div class="parking-lots">
    <div class="page-header">
      <h1>停车场列表</h1>
      <div class="search-controls">
        <a-input
          v-model:value="searchKeyword"
          placeholder="搜索停车场名称或地址..."
          style="width: 300px"
          allow-clear
          @input="filterParkingLots"
        />
        <a-select
          v-model:value="sortBy"
          style="width: 180px; margin-left: 10px"
          placeholder="排序方式"
          @change="handleSortChange"
        >
          <a-select-option value="">默认排序</a-select-option>
          <a-select-option value="rate">价格从低到高</a-select-option>
          <a-select-option value="totalSpace">车位数从多到少</a-select-option>
          <a-select-option value="distance">距离从近到远</a-select-option>
        </a-select>
      </div>
    </div>

    <a-table
        :columns="columns"
        :data-source="filteredLots"
        :loading="parkingStore.isLoading"
        row-key="id"
        :pagination="{
          current: parkingStore.currentPage,
          pageSize: parkingStore.pageSize,
          total: parkingStore.total,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total) => `共 ${total} 条记录`,
          onChange: (page, pageSize) => handlePageChange(page, pageSize)
        }"
        @change="handleTableChange"
      >
      <template #headerCell="{ column }">
        <template v-if="column.key === 'name'">
        </template>
      </template>

      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'freeSpace'">
          <a-tag :color="getFreeSpaceColor(record.freeSpace, record.totalSpace)">
            {{ record.freeSpace }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'occupancyRate'">
          {{ getOccupancyRate(record) }}%
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="getStatusColor(record.status)">
            {{ getStatusText(record.status) }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <span>
            <router-link :to="`/parking-lots/${record.id}`">
              <a-button type="link">查看详情</a-button>
            </router-link>
            <a-divider type="vertical" />
            <a-button type="link" @click="handleReserve(record)">预订</a-button>
          </span>
        </template>
      </template>
    </a-table>

    <div v-if="parkingStore.parkingLots.length === 0" class="empty-state">
      <h3>暂无停车场数据</h3>
      <p>请稍后再试</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useParkingStore } from '../stores/parking';
import { message } from 'ant-design-vue';

const parkingStore = useParkingStore();
const searchKeyword = ref('');
const sortBy = ref('') // 'distance', 'price', 'freeSpace'

onMounted(async () => {
  await parkingStore.fetchParkingLots();
})

// 分页变更处理
const handlePageChange = (page: number, size: number) => {
  parkingStore.fetchParkingLots(page, size, sortBy.value, 'ascend')
}

// 排序变更处理
const handleSortChange = (value: string) => {
  sortBy.value = value
  if (value) {
    parkingStore.fetchParkingLots(parkingStore.currentPage, parkingStore.pageSize, value, 'ascend')
  } else {
    parkingStore.fetchParkingLots(parkingStore.currentPage, parkingStore.pageSize)
  }
}

// 表格排序变更处理
const handleTableChange = (pagination: any, filters: any, sorter: any) => {
  const sortField = sorter.field
  const sortOrder = sorter.order

  // 如果没有排序，清空排序参数
  if (!sortField || !sortOrder) {
    sortBy.value = ''
    parkingStore.fetchParkingLots(pagination.current, pagination.size)
    return
  }

  // Ant Design Vue 的 sortOrder: 'ascend' | 'descend'
  sortBy.value = sortField
  parkingStore.fetchParkingLots(pagination.current, pagination.size, sortField, sortOrder)
}

const filteredLots = computed(() => {
  let lots = parkingStore.parkingLots.map(lot => ({ ...lot }))

  // 搜索过滤
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    lots = lots.filter(lot =>
      lot.name.toLowerCase().includes(keyword) ||
      lot.address.toLowerCase().includes(keyword)
    )
  }

  // 客户端排序（作为后端排序的补充）
  if (sortBy.value) {
    lots.sort((a, b) => {
      switch (sortBy.value) {
        case 'rate':
          return a.rate - b.rate
        case 'totalSpace':
          return b.totalSpace - a.totalSpace
        case 'distance':
          // 距离排序需要用户位置，暂时返回0
          return 0
        default:
          return 0
      }
    })
  }

  return lots
})

const getOccupancyRate = (lot: any) => {
  return ((lot.totalSpace - lot.freeSpace) / lot.totalSpace * 100).toFixed(1)
}

const getStatusText = (status: number) => {
  return status === 1 ? '营业中' : '关闭'
}

const getStatusColor = (status: number) => {
  const colorMap = {
    0: '#FF9800',
    1: '#4CAF50',
    2: '#F44336'
  }
  return colorMap[status as keyof typeof colorMap] || '#999'
}

const getFreeSpaceColor = (freeSpace: number, totalSpace: number) => {
  const rate = freeSpace / totalSpace
  if (rate > 0.5) return 'success' // 充足
  if (rate > 0.2) return 'warning' // 一般
  return 'error' // 紧张
}

const filterParkingLots = () => {
  // 触发filteredLots的重新计算
}

const handleReserve = (lot: any) => {
  // 跳转到停车场详情页进行预订
  window.location.href = `/parking-lots/${lot.id}`
}

const columns = [
  {
    title: '停车场名称',
    dataIndex: 'name',
    key: 'name',
    sorter: true
  },
  {
    title: '地址',
    dataIndex: 'address',
    key: 'address',
    sorter: true
  },
  {
    title: '价格',
    dataIndex: 'rate',
    key: 'rate',
    sorter: true,
    render: (text: number) => `${text}元/小时`
  },
  {
    title: '开放时间',
    dataIndex: 'openTime',
    key: 'openTime',
    sorter: true
  },
  {
    title: '总车位',
    dataIndex: 'totalSpace',
    key: 'totalSpace',
    sorter: true
  },
  {
    title: '空闲车位',
    dataIndex: 'freeSpace',
    key: 'freeSpace',
    sorter: true
  },
  {
    title: '占用率',
    key: 'occupancyRate',
    sorter: false
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    sorter: true
  },
  {
    title: '操作',
    key: 'action',
    sorter: false
  }
]
</script>

<style scoped>
.parking-lots {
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

.search-controls {
  display: flex;
  align-items: center;
}

.action-button {
  padding: 6px 12px;
  border-radius: 6px;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
}

.action-button:not(.secondary) {
  background-color: #f2ac51;
  color: white;
}

.action-button:not(.secondary):hover {
  background-color: #f5c57c;
}

.action-button.secondary {
  background-color: white;
  color: #f2ac51;
  border: 1px solid #f2ac51;
}

.action-button.secondary:hover {
  background-color: #fff7e6;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #999;
}

.empty-icon {
  font-size: 64px;
  margin-bottom: 20px;
}

.empty-state h3 {
  margin: 0 0 10px 0;
  color: #666;
}

.empty-state p {
  margin: 0;
}
</style>
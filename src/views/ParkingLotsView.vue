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
          @change="filterParkingLots"
        >
          <a-select-option value="">默认排序</a-select-option>
          <a-select-option value="price">价格从低到高</a-select-option>
          <a-select-option value="freeSpace">空闲车位从多到少</a-select-option>
          <a-select-option value="distance">距离从近到远</a-select-option>
        </a-select>
      </div>
    </div>
    
<!--    <a-table-->
<!--      :columns="columns"-->
<!--      :data-source="parkingStore.parkingLots"-->
<!--      :loading="parkingStore.isLoading"-->
<!--      :pagination="{-->
<!--        current: parkingStore.currentPage,-->
<!--        pageSize: parkingStore.pageSize,-->
<!--        total: parkingStore.total,-->
<!--        showSizeChanger: true,-->
<!--        showQuickJumper: true,-->
<!--        showTotal: (total) => `共 ${total} 条记录`,-->
<!--        onChange: (page, pageSize) => handlePageChange(page, pageSize)-->
<!--      }"-->
<!--      row-key="id"-->
<!--      bordered-->
<!--      size="middle">-->
<!--    </a-table>-->

    <a-table
        :columns="columns"
        :data-source="parkingStore.parkingLots"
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
      >
      <template #headerCell="{ column }">
        <template v-if="column.key === 'name'">
        </template>
      </template>

      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'name'">
          <a>
            {{ record.name }}
          </a>
        </template>
<!--        <template v-else-if="column.key === 'tags'">-->
<!--        <span>-->
<!--          <a-tag-->
<!--              v-for="tag in record.tags"-->
<!--              :key="tag"-->
<!--              :color="tag === 'loser' ? 'volcano' : tag.length > 5 ? 'geekblue' : 'green'"-->
<!--          >-->
<!--            {{ tag.toUpperCase() }}-->
<!--          </a-tag>-->
<!--        </span>-->
<!--        </template>-->
        <template v-if="column.key === 'action'">
        <span>
          <a-button>启用</a-button>
          <a-divider type="vertical" />
          <a-button>禁用</a-button>
        </span>
        </template>
      </template>
    </a-table>
    
    <div v-if="parkingStore.parkingLots.length === 0" class="empty-state">
      <!-- <div class="empty-icon">🅿️</div> -->
      <h3>暂无停车场数据</h3>
      <p>请稍后再试</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useParkingStore } from '../stores/parking';

const parkingStore = useParkingStore();
const searchKeyword = ref('');
const sortBy = ref('') // 'distance', 'price', 'freeSpace'

onMounted(async () => {
  await parkingStore.fetchParkingLots();
})

// 分页变更处理
const handlePageChange = (page: number, size: number) => {
  parkingStore.fetchParkingLots(page, size)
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
  
  // 排序
  if (sortBy.value) {
    lots.sort((a, b) => {
      switch (sortBy.value) {
        case 'price':
          return a.rate - b.rate
        case 'freeSpace':
          return b.freeSpace - a.freeSpace
        case 'distance':
          // 这里应该根据用户位置计算距离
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
  return status === 1 ? 'success' : 'error'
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

const columns = [
  {
    title: '停车场名称',
    dataIndex: 'name',
    key: 'name'
  },
  {
    title: '地址',
    dataIndex: 'address',
    key: 'address'
  },
  {
    title: '价格',
    dataIndex: 'rate',
    key: 'rate',
    render: (text: number) => `${text}元/小时`
  },
  {
    title: '开放时间',
    dataIndex: 'openTime',
    key: 'openTime'
  },
  {
    title: '总车位',
    dataIndex: 'totalSpace',
    key: 'totalSpace'
  },
  {
    title: '空闲车位',
    dataIndex: 'freeSpace',
    key: 'freeSpace',
    // render: (text: number, record: any) => {
    //   const color = getFreeSpaceColor(text, record.totalSpace)
    //   return `<a-tag color="${color}">${text}</a-tag>`
    // }
  },
  {
    title: '占用率',
    key: 'occupancyRate',
    // render: (_, record: any) => `${getOccupancyRate(record)}%`
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    // render: (text: number) => {
    //   const color = getStatusColor(text)
    //   return `<a-tag color="${color}">${getStatusText(text)}</a-tag>`
    // }
  },
  {
    title: '操作',
    key: 'action',
    // render: (_, record: any) => {
    //   return `
    //     <a href="#" class="action-button">查看详情</a>
    //     <a href="#" class="action-button secondary">推荐车位</a>
    //   `
    // }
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
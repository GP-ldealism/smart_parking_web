import { ref } from 'vue'
import { defineStore } from 'pinia'
import * as parkingApi from '../api/parking';
import { generateMockParkingLots, generateMockParkingSpaces } from '@/mock/parking';

interface ParkingLot {
  id: number
  name: string
  address: string
  longitude: number
  latitude: number
  totalSpace: number
  freeSpace: number
  rate: number
  openTime: string
  status: number
}

interface ParkingSpace {
  id: number
  parkingLotId: number
  spaceNo: string
  type: number
  status: number
}

export const useParkingStore = defineStore('parking', () => {
  const parkingLots = ref<ParkingLot[]>([])
  const selectedLot = ref<ParkingLot | null>(null)
  const parkingSpaces = ref<ParkingSpace[]>([])
  const isLoading = ref(false)
  const total = ref(0)
  const currentPage = ref(1)
  const pageSize = ref(10)

  // 缓存数据
  let mockParkingLots: ParkingLot[] = generateMockParkingLots(50)

  // 模拟延迟
  const delay = (ms: number = 500) => new Promise(resolve => setTimeout(resolve, ms))

  // 获取停车场列表
  const fetchParkingLots = async (page: number = 1, size: number = 10, sortField?: string, sortOrder?: string) => {
    isLoading.value = true
    try {
      const response = await parkingApi.getParkingLots({ page, size, sortField, sortOrder })
      if (response.code === 20000) {
        parkingLots.value = response.data.records || []
        total.value = response.data.total || 0
        currentPage.value = response.data.current || 1
        pageSize.value = response.data.size || 10
      }

      // await delay()  // 模拟网络延迟
      // const start = (page - 1) * size
      // const end = start + size
      // const records = mockParkingLots.slice(start, end);

      // parkingLots.value = records;
      // total.value = mockParkingLots.length || 0;
      // currentPage.value = page || 1;
      // pageSize.value = size || 10;
    } catch (error) {
      console.error('获取停车场列表失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  // 获取停车场详情
  const fetchParkingLotDetail = async (id: number) => {
    isLoading.value = true
    try {
      const response = await parkingApi.getParkingLotDetail(id)
      if (response.code == 20000) {
        selectedLot.value = response.data
      }
    } catch (error) {
      console.error('获取停车场详情失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  // 获取停车场车位状态
  const fetchParkingLotSpaces = async (parkingLotId: number, current: number = 1, size: number = 10) => {
    isLoading.value = true
    try {
      const response = await parkingApi.getParkingLotSpaces(parkingLotId, current, size)
      if (response.code === 20000) {
        parkingSpaces.value = response.data.records || []
        total.value = response.data.total || 0
        currentPage.value = response.data.current || 1
        pageSize.value = response.data.size || 10
      }
    } catch (error) {
      console.error('获取车位状态失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  // 获取附近停车场
  const fetchNearbyParkingLots = async (params: {
    longitude: number
    latitude: number
    radius?: number
  }) => {
    isLoading.value = true
    try {
      const response = await parkingApi.getNearbyParkingLots(params)
      if (response.code === 20000) {
        return response.data
      }
      return []
    } catch (error) {
      console.error('获取附近停车场失败:', error)
      return []
    } finally {
      isLoading.value = false
    }
  }

  // 获取空闲车位
  const fetchFreeSpaces = async (parkingLotId: number) => {
    isLoading.value = true
    try {
      const response = await parkingApi.getFreeSpaces(parkingLotId)
      if (response.code === 20000) {
        return response.data
      }
      return []
    } catch (error) {
      console.error('获取空闲车位失败:', error)
      return []
    } finally {
      isLoading.value = false
    }
  }

  // 清除选中的停车场
  const clearSelectedLot = () => {
    selectedLot.value = null
    parkingSpaces.value = []
  }

  return {
    parkingLots,
    selectedLot,
    parkingSpaces,
    isLoading,
    total,
    currentPage,
    pageSize,
    fetchParkingLots,
    fetchParkingLotDetail,
    fetchParkingLotSpaces,
    fetchNearbyParkingLots,
    fetchFreeSpaces,
    clearSelectedLot
  }
})
import { ref } from 'vue'
import { defineStore } from 'pinia'
import * as orderApi from '../api/order'
import { useUserStore } from './user'

interface Order {
  id: number
  orderNo: string
  userId: number
  parkingLotId: number
  spaceNo: string
  plateNumber: string
  type: number
  startTime: string
  endTime: string | null
  durationMinutes: number | null
  amount: number
  status: number
}

export const useOrderStore = defineStore('order', () => {
  const orders = ref<Order[]>([])
  const currentOrder = ref<Order | null>(null)
  const isLoading = ref(false)

  // 获取用户订单列表
  const fetchOrders = async (sortField?: string, sortOrder?: string) => {
    isLoading.value = true
    try {
      const userStore = useUserStore()
      if (userStore.user) {
        const response = await orderApi.getUserOrders({
          userId: userStore.user.id,
          sortField,
          sortOrder
        })
        if (response.code === 20000) {
          orders.value = response.data
        }
      }
    } catch (error) {
      console.error('获取订单列表失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  // 获取订单详情
  const fetchOrderDetail = async (id: number) => {
    isLoading.value = true
    try {
      const response = await orderApi.getOrderDetail(id)
      if (response.code === 20000) {
        currentOrder.value = response.data
      }
    } catch (error) {
      console.error('获取订单详情失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  // 创建订单
  const createOrder = async (orderData: {
    parkingLotId: number
    spaceNo: string
    plateNumber: string
    type: number
  }) => {
    isLoading.value = true
    try {
      const userStore = useUserStore()
      const response = await orderApi.createOrder({
        ...orderData,
        userId: userStore.user!.id
      })
      if (response.code === 20000) {
        return response.data
      } else {
        throw new Error(response.message)
      }
    } catch (error) {
      console.error('创建订单失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 取消订单
  const cancelOrder = async (id: number) => {
    isLoading.value = true
    try {
      const response = await orderApi.cancelOrder(id)
      if (response.code === 0) {
        await fetchOrders()
        return true
      } else {
        throw new Error(response.message)
      }
    } catch (error) {
      console.error('取消订单失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 完成订单
  const completeOrder = async (id: number) => {
    isLoading.value = true
    try {
      const response = await orderApi.completeOrder(id)
      if (response.code === 0) {
        await fetchOrders()
        return true
      } else {
        throw new Error(response.message)
      }
    } catch (error) {
      console.error('完成订单失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 完成订单并支付
  const completeAndPay = async (id: number, couponId?: number) => {
    isLoading.value = true
    try {
      const response = await orderApi.completeAndPay(id, couponId)
      if (response.code === 20000) {
        // 返回支付URL
        return response.data
      } else {
        throw new Error(response.message)
      }
    } catch (error) {
      console.error('完成订单并支付失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 清除当前订单
  const clearCurrentOrder = () => {
    currentOrder.value = null
  }

  return {
    orders,
    currentOrder,
    isLoading,
    fetchOrders,
    fetchOrderDetail,
    createOrder,
    cancelOrder,
    completeOrder,
    completeAndPay,
    clearCurrentOrder
  }
})
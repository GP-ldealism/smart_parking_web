import { get, post, put } from './index'

export const getUserOrders = (params: {
  userId: number
  sortField?: string
  sortOrder?: string
}) => {
  return get('/parkingOrder/user', params)
}

export const getOrderDetail = (id: number) => {
  return get(`/parkingOrder/${id}`)
}

export const createOrder = (orderData: {
  userId: number
  parkingLotId: number
  spaceNo: string
  plateNumber: string
  type: number
}) => {
  return post('/parkingOrder/create', orderData)
}

export const cancelOrder = (id: number) => {
  return post(`/parkingOrder/${id}/cancel`)
}

export const completeOrder = (id: number) => {
  return post(`/parkingOrder/${id}/complete`)
}

export const completeAndPay = (id: number, couponId?: number) => {
  const params: any = {}
  if (couponId) {
    params.couponId = couponId
  }
  return post(`/parkingOrder/${id}/completeAndPay`, params)
}

export const getParkingLotOrders = (parkingLotId: number) => {
  return get(`/parkingOrder/parkingLot/${parkingLotId}`)
}
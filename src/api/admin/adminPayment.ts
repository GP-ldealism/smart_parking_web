import { get, post } from '../index'

export interface PaymentRecord {
  id?: number
  orderNo?: string
  userId?: number
  parkingLotId?: number
  spaceNo?: string
  plateNumber?: string
  type?: number
  startTime?: string
  endTime?: string
  durationMinutes?: number
  amount?: number
  status?: number
  paymentNo?: string
  paymentMethod?: number
  paymentStatus?: number
  transactionId?: string
  paymentTime?: string
  createBy?: number
  createTime?: string
  updateBy?: number
  updateTime?: string
}

export interface PageResult {
  records: PaymentRecord[]
  total: number
  current: number
  size: number
}

export interface PaymentStats {
  totalCount: number
  successCount: number
  pendingCount: number
  failedCount: number
}

export const getPaymentPage = (params: {
  page?: number
  size?: number
  paymentStatus?: number
  paymentMethod?: number
  orderId?: number
}) => {
  return get<PageResult>('/payment/page', params)
}

export const getPaymentList = (params?: {
  paymentStatus?: number
  paymentMethod?: number
}) => {
  return get<PaymentRecord[]>('/payment/list', params)
}

export const getPaymentById = (id: number) => {
  return get<PaymentRecord>(`/payment/${id}`)
}

export const getPaymentByOrderId = (orderId: number) => {
  return get<PaymentRecord>(`/payment/order/${orderId}`)
}

export const getUserPayments = (userId: number) => {
  return get<PaymentRecord[]>(`/payment/user?userId=${userId}`)
}

export const updatePaymentStatus = (id: number, paymentStatus: number) => {
  return post<void>(`/payment/${id}/status?paymentStatus=${paymentStatus}`)
}

export const getPaymentStats = (params?: {
  startDate?: string
  endDate?: string
}) => {
  return get<PaymentStats>('/payment/admin/statistics', params)
}
import { get, post } from './index'

// 获取支付记录列表
export const getPaymentRecords = (params?: {
  page?: number
  size?: number
}) => {
  return get('/payment/list', params)
}

// 获取支付记录详情
export const getPaymentDetail = (id: number) => {
  return get(`/payment/${id}`)
}

// 创建支付
export const createPayment = (paymentData: {
  orderId: number
  amount: number
  paymentMethod: number
}) => {
  return post('/payment/create', paymentData)
}
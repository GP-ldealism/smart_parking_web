import { get, post } from './index'

// 获取用户优惠券列表
export const getUserCoupons = (userId: number, current: number = 1, size: number = 10) => {
  return get(`/coupon/list?userId=${userId}&current=${current}&size=${size}`)
}

// 使用优惠券
export const useCoupon = (id: number, orderId: number) => {
  return post(`/coupon/${id}/use`, { orderId })
}

// 根据优惠码查询优惠券
export const getCouponByCode = (code: string) => {
  return get(`/coupon/code/${code}`)
}
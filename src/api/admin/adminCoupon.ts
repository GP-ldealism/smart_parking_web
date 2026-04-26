import { get, post, del, put } from '../index'

export interface Coupon {
  id?: number
  userId?: number
  code?: string
  name: string
  type?: number
  value?: number
  minAmount?: number
  startTime?: string
  endTime?: string
  status?: number
  usedTime?: string
  usedOrderId?: number
  createBy?: number
  createTime?: string
}

export interface PageResult {
  records: Coupon[]
  total: number
  current: number
  size: number
}

export interface CouponStats {
  totalCount: number
  unusedCount: number
  usedCount: number
  expiredCount: number
}

export const getCouponPage = (params: {
  page?: number
  size?: number
  name?: string
  type?: number
  status?: number
}) => {
  return get<PageResult>('/coupon/admin/page', params)
}

export const getCouponList = (params?: {
  userId?: number
  type?: number
  status?: number
}) => {
  return get<Coupon[]>('/coupon/list', params)
}

export const getCouponById = (id: number) => {
  return get<Coupon>(`/coupon/${id}`)
}

export const createCoupon = (data: Coupon) => {
  return post<Coupon>('/coupon', data)
}

export const updateCoupon = (id: number, data: Partial<Coupon>) => {
  return put<Coupon>(`/coupon/${id}`, data)
}

export const deleteCoupon = (id: number) => {
  return del<void>(`/coupon/${id}`)
}

export const getCouponByCode = (code: string) => {
  return get<Coupon>(`/coupon/code/${code}`)
}

export const useCoupon = (id: number, orderId: number) => {
  return post<void>(`/coupon/${id}/use?orderId=${orderId}`)
}

export const getUserAvailableCoupons = (userId: number) => {
  return get<Coupon[]>(`/coupon/user/${userId}/available`)
}

export const getCouponStats = () => {
  return get<CouponStats>('/coupon/admin/statistics')
}

export interface CouponPushDTO {
  name: string
  type: number
  value: number
  minAmount: number
  startTime: string
  endTime: string
  code?: string
  pushScope: number
  userIds?: number[]
}

export const pushCoupon = (data: CouponPushDTO) => {
  return post<void>('/coupon/push', data)
}
import { get, post, put, del } from '../index'

export interface UserPlate {
  id?: number
  userId?: number
  plateNumber: string
  isDefault?: number
  status?: number
  version?: number
  createBy?: number
  createTime?: string
  updateBy?: number
  updateTime?: string
  isDeleted?: number
}

export interface PageResult {
  records: UserPlate[]
  total: number
  size: number
  current: number
  pages: number
}

export const getPlatePage = (params: {
  current?: number
  size?: number
  userId?: number
  plateNumber?: string
  isDefault?: number
  status?: number
}) => {
  return get<PageResult>('/plate/page', params)
}

export const getPlateById = (id: number) => {
  return get<UserPlate>(`/plate/${id}`)
}

export const createPlate = (data: UserPlate) => {
  return post<UserPlate>('/plate', data)
}

export const updatePlate = (id: number, data: UserPlate) => {
  return put<UserPlate>(`/plate/${id}`, data)
}

export const deletePlate = (id: number) => {
  return del<void>(`/plate/${id}`)
}

export const batchDeletePlates = (ids: number[]) => {
  return post<void>('/plate/batch-delete', ids)
}

export const updatePlateStatus = (id: number, status: number) => {
  return put<void>(`/plate/${id}/status?status=${status}`)
}

export const setDefaultPlate = (id: number) => {
  return put<void>(`/plate/${id}/default`)
}

export const getPlateStats = () => {
  return get<{
    total: number
    active: number
    defaultCount: number
    inactive: number
  }>('/plate/stats')
}

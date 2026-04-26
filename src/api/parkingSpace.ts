import { get, post, put, del } from './index'

export interface ParkingSpace {
  id?: number
  parkingLotId: number
  spaceNo: string
  type?: number // 0=普通 1=新能源 2=VIP
  status?: number // 0=占用 1=空闲
  version?: number
  createBy?: number
  createTime?: string
  updateBy?: number
  updateTime?: string
  isDeleted?: number
}

export interface PageResult {
  records: ParkingSpace[]
  total: number
  size: number
  current: number
  pages: number
}

export const getSpacePage = (params: {
  current?: number
  size?: number
  parkingLotId?: number
  spaceNo?: string
  type?: number
  status?: number
}) => {
  return get<PageResult>('/parking-space/page', params)
}

export const getSpacesByLotId = (parkingLotId: number, params?: {
  current?: number
  size?: number
  spaceNo?: string
}) => {
  return get<PageResult>(`/parking-space/list/${parkingLotId}`, params)
}

export const getSpaceById = (id: number) => {
  return get<ParkingSpace>(`/parking-space/${id}`)
}

export const createSpace = (data: ParkingSpace) => {
  return post<ParkingSpace>('/parking-space', data)
}

export const updateSpace = (id: number, data: ParkingSpace) => {
  return put<ParkingSpace>(`/parking-space/${id}`, data)
}

export const deleteSpace = (id: number) => {
  return del<void>(`/parking-space/${id}`)
}

export const batchDeleteSpaces = (ids: number[]) => {
  return post<void>('/parking-space/batch', ids)
}

export const updateSpaceStatus = (id: number, status: number) => {
  return put<void>(`/parking-space/${id}/status?status=${status}`)
}

export const getSpaceStats = (parkingLotId: number) => {
  return get<{ total: number; free: number; occupied: number; typeStats: Record<number, number> }>(`/parking-space/stats/${parkingLotId}`)
}

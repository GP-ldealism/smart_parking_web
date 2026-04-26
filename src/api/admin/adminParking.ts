import { get, post, del, put } from '../index'

export interface ParkingLot {
  id?: number
  name: string
  address: string
  longitude?: number
  latitude?: number
  totalSpace: number
  freeSpace?: number
  rate: number
  openTime?: string
  status?: number
  createTime?: string
  updateTime?: string
}

export interface PageResult {
  records: ParkingLot[]
  total: number
  current: number
  size: number
}

export const getParkingLotPage = (params: {
  page?: number
  size?: number
  name?: string
}) => {
  return get<PageResult>('/parkingLot/list', params)
}

export const getParkingLotList = (params?: {
  name?: string
  status?: number
}) => {
  return get<ParkingLot[]>('/parkingLot/list', params)
}

export const getParkingLotById = (id: number) => {
  return get<ParkingLot>(`/parkingLot/${id}`)
}

export const createParkingLot = (data: ParkingLot) => {
  return post<number>('/parkingLot', data)
}

export const updateParkingLot = (id: number, data: Partial<ParkingLot>) => {
  return put<void>(`/parkingLot/${id}`, data)
}

export const deleteParkingLot = (id: number) => {
  return del<void>(`/parkingLot/${id}`)
}

export const updateParkingLotStatus = (id: number, status: number) => {
  return put<void>(`/parkingLot/${id}/status?status=${status}`)
}
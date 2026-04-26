import { get, post } from './index'

export const getParkingLots = (params?: {
  page?: number
  size?: number
  sortField?: string
  sortOrder?: string
}) => {
  return get('/parkingLot/list', params)
}

export const getParkingLotDetail = (id: number) => {
  return get(`/parkingLot/${id}`)
}

export const getParkingLotSpaces = (id: number, current: number = 1, size: number = 10) => {
  return get(`/parkingLot/${id}/spaces?current=${current}&size=${size}`)
}

export const getNearbyParkingLots = (params: {
  longitude: number
  latitude: number
  radius?: number
}) => {
  return get('/parkingLot/nearby', params)
}

export const getFreeSpaces = (id: number) => {
  return get(`/parkingLot/${id}/freeSpaces`)
}
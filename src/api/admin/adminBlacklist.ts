import { get, post, del, put } from '../index'

export interface Blacklist {
  id?: number
  plateNumber: string
  reason: string
  expireTime?: string
  createBy?: number
  createTime?: string
  updateBy?: number
  updateTime?: string
}

export interface PageResult {
  records: Blacklist[]
  total: number
  current: number
  size: number
}

export const getBlacklistPage = (params: {
  page?: number
  size?: number
  plateNumber?: string
  reason?: string
}) => {
  return get<PageResult>('/blacklist/page', params)
}

export const getBlacklistList = (params?: {
  plateNumber?: string
}) => {
  return get<Blacklist[]>('/blacklist/list', params)
}

export const getBlacklistById = (id: number) => {
  return get<Blacklist>(`/blacklist/${id}`)
}

export const addBlacklist = (data: Blacklist) => {
  return post<Blacklist>('/blacklist', data)
}

export const updateBlacklist = (id: number, data: Partial<Blacklist>) => {
  return put<Blacklist>(`/blacklist/${id}`, data)
}

export const removeBlacklist = (id: number) => {
  return del<void>(`/blacklist/${id}`)
}

export const checkPlateInBlacklist = (plateNumber: string) => {
  return get<boolean>(`/blacklist/check/${plateNumber}`)
}

export const batchAddBlacklist = (data: Blacklist[]) => {
  return post<void>('/blacklist/batch', data)
}
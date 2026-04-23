import { get, post } from '../index'

export interface SysLog {
  id?: number
  userId?: number
  content: string
  ip?: string
  createTime?: string
}

export interface PageResult {
  records: SysLog[]
  total: number
  current: number
  size: number
}

export const getLogPage = (params: {
  page?: number
  size?: number
  userId?: number
  content?: string
  startDate?: string
  endDate?: string
}) => {
  return get<PageResult>('/sysLog/page', params)
}

export const getLogList = (params?: {
  userId?: number
  startDate?: string
  endDate?: string
}) => {
  return get<SysLog[]>('/sysLog/list', params)
}

export const getLogById = (id: number) => {
  return get<SysLog>(`/sysLog/${id}`)
}

export const createLog = (data: SysLog) => {
  return post<SysLog>('/sysLog', data)
}

export const getUserLogs = (userId: number) => {
  return get<SysLog[]>(`/sysLog/user/${userId}`)
}
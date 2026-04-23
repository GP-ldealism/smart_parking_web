import { get, post, del, put } from '../index'

export interface User {
  id?: number
  username: string
  password?: string
  nickname?: string
  phone?: string
  role?: number
  status?: number
  createTime?: string
  updateTime?: string
}

export interface PageResult {
  records: User[]
  total: number
  current: number
  size: number
}

export const getUserPage = (params: {
  page?: number
  size?: number
  username?: string
  role?: number
}) => {
  return get<PageResult>('/userManagement/page', params)
}

export const getUserList = (params?: {
  username?: string
  role?: number
}) => {
  return get<User[]>('/userManagement/list', params)
}

export const getUserById = (userId: number) => {
  return get<User>(`/userManagement/${userId}`)
}

export const createUser = (userData: User) => {
  return post<number>('/userManagement', userData)
}

export const updateUser = (userId: number, userData: Partial<User>) => {
  return put<void>(`/userManagement/${userId}`, userData)
}

export const deleteUser = (userId: number) => {
  return del<void>(`/userManagement/${userId}`)
}

export const updateUserStatus = (userId: number, status: number) => {
  return put<void>(`/userManagement/${userId}/status`, { status })
}
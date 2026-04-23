import { get, post, del, put } from '../index'

export interface Notification {
  id?: number
  userId?: number
  title: string
  content: string
  type?: number
  isRead?: number
  bizId?: string
  createBy?: number
  createTime?: string
}

export interface PageResult {
  records: Notification[]
  total: number
  current: number
  size: number
}

export interface NotificationStats {
  totalCount: number
  unreadCount: number
  readCount: number
}

export const getNotificationPage = (params: {
  page?: number
  size?: number
  userId?: number
  title?: string
  type?: number
  isRead?: number
}) => {
  return get<PageResult>('/notification/admin/page', params)
}

export const getNotificationById = (id: number) => {
  return get<Notification>(`/notification/${id}`)
}

export const createNotification = (data: Notification) => {
  return post<Notification>('/notification', data)
}

export const deleteNotification = (id: number) => {
  return del<void>(`/notification/${id}`)
}

export const markAsRead = (id: number) => {
  return put<void>(`/notification/${id}/read`)
}

export const batchMarkAsRead = (ids: number[]) => {
  return put<void>('/notification/batch/read', { ids })
}

export const getUserNotifications = (userId: number, isRead?: number) => {
  return get<Notification[]>(`/notification/user/${userId}?isRead=${isRead}`)
}

export const getUnreadCount = (userId: number) => {
  return get<number>(`/notification/user/${userId}/unread-count`)
}

export const getNotificationStats = () => {
  return get<NotificationStats>('/notification/admin/statistics')
}
import { get, put } from './index'

export const getUserNotifications = (userId: number) => {
  return get(`/notification/user/${userId}`)
}

export const markAsRead = (id: number) => {
  return put(`/notification/${id}/read`)
}

export const batchMarkAsRead = (ids: number[]) => {
  return put(`/notification/batch/read`, { ids })
}

export const getUnreadCount = (userId: number) => {
  return get(`/notification/user/${userId}/unreadCount`)
}
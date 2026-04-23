import { get, put } from './index'

export interface UserPreference {
  id?: number
  userId?: number
  preferDistance?: number
  preferPrice?: number
  preferType?: number
}

export const getUserPreference = (userId: number) => {
  return get<UserPreference>(`/userManagement/${userId}/preference`)
}

export const updateUserPreference = (userId: number, data: UserPreference) => {
  return put<UserPreference>(`/userManagement/${userId}/preference`, data)
}
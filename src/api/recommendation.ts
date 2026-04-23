import { get } from './index'

export const getRecommendations = (params: {
  longitude: number
  latitude: number
  userId?: number
}) => {
  return get('/recommendation/parkingLots', params)
}
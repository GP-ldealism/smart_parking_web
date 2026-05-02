import { get } from './index'

export const getRecommendations = (params: {
  longitude: number
  latitude: number
  userId?: number
}) => {
  // return get('/recommendation/parkingLots', params)
  return get('algorithm/recommend', params);
}

export interface RecommendationResult {
  id: number
  name: string
  address: string
  longitude: number
  latitude: number
  totalSpace: number
  freeSpace: number
  rate: number
  openTime: string
  status: number
  score: number
  distance: number
  freeSpaceRate: number
  reason: string
}
import { get } from './index'

export const getPredictionOverview = (parkingLotId: number) => {
  return get(`/prediction/parkingLot/${parkingLotId}/24h`)
}

export const getPredictionAtTime = (params: {
  parkingLotId: number
  time: string
}) => {
  return get(`/prediction/parkingLot/${params.parkingLotId}/time`, {
    predictTime: params.time
  })
}

export const getBestTime = (parkingLotId: number) => {
  return get(`/prediction/parkingLot/${parkingLotId}/bestTime`)
}
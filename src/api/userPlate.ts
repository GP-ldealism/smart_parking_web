import axios from 'axios'

const API_BASE_URL = '/api'

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

axiosInstance.interceptors.response.use(
  (response) => {
    const responseData = response.data
    if (responseData && responseData.code === 40100) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
      return Promise.reject(new Error(responseData.message || '未授权'))
    }
    return responseData
  },
  (error) => {
    console.error('响应错误:', error)
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export interface UserPlate {
  id?: number
  userId?: number
  plateNumber: string
  plateType?: number
  isDefault?: number
  status?: number
  createTime?: string
}

export const getUserPlates = (userId: number) => {
  return axiosInstance({
    url: `/userManagement/${userId}/plates`,
    method: 'get'
  })
}

export const getAvailablePlates = (userId: number) => {
  return axiosInstance({
    url: `/userManagement/${userId}/plates/available`,
    method: 'get'
  })
}

export const addUserPlate = (userId: number, data: UserPlate) => {
  return axiosInstance({
    url: `/userManagement/${userId}/plates`,
    method: 'post',
    data
  })
}

export const deleteUserPlate = (plateId: number) => {
  return axiosInstance({
    url: `/userManagement/plates/${plateId}`,
    method: 'delete'
  })
}

export const setDefaultPlate = (plateId: number) => {
  return axiosInstance({
    url: `/userManagement/plates/${plateId}/default`,
    method: 'put'
  })
}

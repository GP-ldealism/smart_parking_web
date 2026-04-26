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

export interface SysDict {
  id?: number
  dictType: string
  dictLabel: string
  dictValue: string
  dictSort?: number
  sortOrder?: number
  status?: number
  remark?: string
  createTime?: string
  updateTime?: string
}

export const getDictList = (dictType?: string) => {
  return axiosInstance({
    url: '/sys-dict/list',
    method: 'get',
    params: dictType ? { dictType } : undefined
  })
}

export const getDictDetail = (id: number) => {
  return axiosInstance({
    url: `/sys-dict/${id}`,
    method: 'get'
  })
}

export const createDict = (data: SysDict) => {
  return axiosInstance({
    url: '/sys-dict',
    method: 'post',
    data
  })
}

export const updateDict = (id: number, data: SysDict) => {
  return axiosInstance({
    url: `/sys-dict/${id}`,
    method: 'put',
    data
  })
}

export const deleteDict = (id: number) => {
  return axiosInstance({
    url: `/sys-dict/${id}`,
    method: 'delete'
  })
}

export const getDictByType = (dictType: string) => {
  return axiosInstance({
    url: `/sys-dict/type/${dictType}`,
    method: 'get'
  })
}

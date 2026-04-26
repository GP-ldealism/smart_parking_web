import axios from 'axios'

// API基础配置
const API_BASE_URL = '/api'

// 创建axios实例
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 响应接口定义
interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

// 请求拦截器
axiosInstance.interceptors.request.use(
  (config) => {
    // 添加认证token
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('请求错误:', error);
    return Promise.reject(error);
  }
)

// 响应拦截器
axiosInstance.interceptors.response.use(
  (response) => {
    const responseData = response.data;
    if (responseData && responseData.code === 40100) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      return Promise.reject(new Error(responseData.message || '未授权'));
    }
    return responseData;
  },
  (error) => {
    console.error('响应错误:', error);

    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
)

// GET请求
export function get<T>(url: string, params?: any) {
  return axiosInstance.get<ApiResponse<T>>(url, { params })
}

// POST请求
export function post<T>(url: string, data?: any) {
  return axiosInstance.post<ApiResponse<T>>(url, data)
}

// PUT请求
export function put<T>(url: string, data?: any) {
  return axiosInstance.put<ApiResponse<T>>(url, data)
}

// DELETE请求
export function del<T>(url: string) {
  return axiosInstance.delete<ApiResponse<T>>(url)
}
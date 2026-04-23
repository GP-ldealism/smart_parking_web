import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import * as userApi from '../api/user'

interface User {
  id: string
  username: string
  nickname: string
  phone: string
  role: number
  status: number
}

export const useUserStore = defineStore('user', () => {
  const user = ref<User | null>(null)
  const token = ref<string>('')
  const isLoading = ref(false)

  // 计算属性
  const isLoggedIn = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => user.value?.role === 1)

  // 初始化用户状态
  const initUser = () => {
    const savedToken = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    
    if (savedToken && savedUser) {
      token.value = savedToken
      user.value = JSON.parse(savedUser)
    }
  }

  // 登录
  const login = async (username: string, password: string) => {
    isLoading.value = true
    try {
      const response = await userApi.login(username, password)
      // 后端返回的code是20000表示成功
      if (response.code == 20000) {
        // 后端返回的是完整的用户对象，直接使用
        const userData = response.data
        
        // 创建兼容的User对象
        user.value = {
          id: userData.id,
          username: userData.username,
          nickname: userData.nickname || '',
          phone: userData.phone || '',
          role: userData.role,
          status: userData.status || 0
        }
        
        // 使用后端返回的JWT token
        token.value = userData.token
        localStorage.setItem('token', token.value)
        localStorage.setItem('user', JSON.stringify(user.value))
        return true
      } else {
        throw new Error(response.message || '登录失败')
      }
    } catch (error: any) {
      console.error('登录失败:', error.message || error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 注册
  const register = async (userData: {
    username: string
    password: string
    nickname: string
    phone: string
  }) => {
    isLoading.value = true
    try {
      const response = await userApi.register(userData)
      if (response.code == 20000) {
        return true
      } else {
        throw new Error(response.message || '注册失败')
      }
    } catch (error) {
      console.error('注册失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 获取用户信息
  const getUserInfo = async () => {
    try {
      const response = await userApi.getUserInfo()
      if (response.code == 20000) {
        const userData = response.data
        user.value = {
          id: userData.id,
          username: userData.username,
          nickname: userData.nickname || '',
          phone: userData.phone || '',
          role: userData.role,
          status: userData.status || 0
        }
        localStorage.setItem('user', JSON.stringify(user.value))
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
    }
  }

  // 更新用户信息
  const updateUserInfo = async (userData: {
    nickname?: string
    phone?: string
  }) => {
    isLoading.value = true
    try {
      const response = await userApi.updateUserInfo(userData)
      if (response.code == 20000) {
        await getUserInfo()
        return true
      } else {
        throw new Error(response.message || '更新失败')
      }
    } catch (error) {
      console.error('更新用户信息失败:', error)
      throw error
    } finally {
      isLoading.value = false
    }
  }

  // 退出登录
  const logout = async () => {
    try {
      await userApi.logout()
    } catch (error) {
      console.error('退出登录失败:', error)
    } finally {
      token.value = ''
      user.value = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
  }

  return {
    user,
    token,
    isLoading,
    isLoggedIn,
    isAdmin,
    initUser,
    login,
    register,
    getUserInfo,
    updateUserInfo,
    logout
  }
})
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'

const router = useRouter()
const userStore = useUserStore()

const formData = ref({
  username: '',
  password: '',
  confirmPassword: '',
  nickname: '',
  phone: ''
})

const errorMessage = ref('')
const isLoading = ref(false)

const validateForm = () => {
  if (!formData.value.username) {
    errorMessage.value = '请输入用户名'
    return false
  }
  
  if (!formData.value.password) {
    errorMessage.value = '请输入密码'
    return false
  }
  
  if (formData.value.password !== formData.value.confirmPassword) {
    errorMessage.value = '两次输入的密码不一致'
    return false
  }
  
  if (!formData.value.nickname) {
    errorMessage.value = '请输入昵称'
    return false
  }
  
  if (!formData.value.phone) {
    errorMessage.value = '请输入手机号'
    return false
  }
  
  // 简单的手机号验证
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(formData.value.phone)) {
    errorMessage.value = '请输入正确的手机号'
    return false
  }
  
  return true
}

const handleRegister = async () => {
  if (!validateForm()) {
    return
  }
  
  isLoading.value = true
  errorMessage.value = ''
  
  try {
    await userStore.register({
      username: formData.value.username,
      password: formData.value.password,
      nickname: formData.value.nickname,
      phone: formData.value.phone
    })
    
    // 注册成功后跳转到登录页
    router.push('/login')
  } catch (error: any) {
    errorMessage.value = error.message || '注册失败，请稍后重试'
  } finally {
    isLoading.value = false
  }
}

const handleKeyPress = (event: KeyboardEvent) => {
  if (event.key === 'Enter') {
    handleRegister()
  }
}

const goToLogin = () => {
  router.push('/login')
}
</script>

<template>
  <div class="register-container" @keyup="handleKeyPress">
    <div class="register-form">
      <h2>智慧停车云平台</h2>
      <p class="subtitle">用户注册</p>
      
      <div v-if="errorMessage" class="error-message">
        {{ errorMessage }}
      </div>
      
      <div class="form-group">
        <label for="username">用户名</label>
        <input
          type="text"
          id="username"
          v-model="formData.username"
          placeholder="请输入用户名"
          :disabled="isLoading"
        />
      </div>
      
      <div class="form-group">
        <label for="password">密码</label>
        <input
          type="password"
          id="password"
          v-model="formData.password"
          placeholder="请输入密码"
          :disabled="isLoading"
        />
      </div>
      
      <div class="form-group">
        <label for="confirmPassword">确认密码</label>
        <input
          type="password"
          id="confirmPassword"
          v-model="formData.confirmPassword"
          placeholder="请再次输入密码"
          :disabled="isLoading"
        />
      </div>
      
      <div class="form-group">
        <label for="nickname">昵称</label>
        <input
          type="text"
          id="nickname"
          v-model="formData.nickname"
          placeholder="请输入昵称"
          :disabled="isLoading"
        />
      </div>
      
      <div class="form-group">
        <label for="phone">手机号</label>
        <input
          type="tel"
          id="phone"
          v-model="formData.phone"
          placeholder="请输入手机号"
          :disabled="isLoading"
        />
      </div>
      
      <button 
        class="register-button"
        @click="handleRegister"
        :disabled="isLoading"
      >
        {{ isLoading ? '注册中...' : '注册' }}
      </button>
      
      <div class="login-link">
        已有账号？
        <a href="javascript:void(0)" @click="goToLogin">立即登录</a>
      </div>
    </div>
  </div>
</template>

<style scoped>
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: url('../assets/car_bg.jpeg') no-repeat center center;
  background-size: cover;
  position: relative;
}

.register-container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 200, 207, 0.85);
  backdrop-filter: blur(5px);
}

.register-form {
  background: white;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 450px;
  position: relative;
  z-index: 1;
}

h2 {
  text-align: center;
  color: #333;
  margin-bottom: 8px;
}

.subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 30px;
}

.error-message {
  background-color: #fff1f0;
  color: #ff4d4f;
  padding: 12px;
  border-radius: 6px;
  margin-bottom: 20px;
  border: 1px solid #ffccc7;
}

.form-group {
  margin-bottom: 20px;
}

label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #333;
}

input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 16px;
  transition: all 0.3s;
}

input:focus {
  outline: none;
  border-color: #00C8CF;
  box-shadow: 0 0 0 2px rgba(0, 200, 207, 0.2);
}

input:disabled {
  background-color: #f5f5f5;
  cursor: not-allowed;
}

.register-button {
  width: 100%;
  padding: 12px;
  background-color: #00C8CF;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.3s;
}

.register-button:hover:not(:disabled) {
  background-color: #009A9F;
}

.register-button:disabled {
  background-color: #d9d9d9;
  cursor: not-allowed;
}

.login-link {
  text-align: center;
  margin-top: 20px;
  color: #666;
}

.login-link a {
  color: #00C8CF;
  text-decoration: none;
}

.login-link a:hover {
  text-decoration: underline;
}
</style>
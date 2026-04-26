<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const handleBackToHome = () => {
  router.push('/')
}

const handleBackToOrders = () => {
  router.push('/orders')
}
</script>

<template>
  <div class="pay-fail-container">
    <div class="fail-card">
      <div class="fail-icon">
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="40" cy="40" r="40" fill="#FFF1F0"/>
          <path d="M25 25L55 55M55 25L25 55" stroke="#FF4D4F" stroke-width="4" stroke-linecap="round"/>
        </svg>
      </div>
      <h1 class="fail-title">支付失败</h1>
      <p class="fail-message">很抱歉，您的支付未能完成</p>
      <p class="fail-tip">您可以稍后重试，或联系客服寻求帮助</p>
      
      <div class="fail-actions">
        <button class="action-button primary-button" @click="handleBackToOrders">
          查看订单
        </button>
        <button class="action-button secondary-button" @click="handleBackToHome">
          返回首页
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pay-fail-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.fail-card {
  background: white;
  border-radius: 16px;
  padding: 60px 40px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 400px;
  width: 100%;
}

.fail-icon {
  margin-bottom: 24px;
  display: flex;
  justify-content: center;
}

.fail-title {
  font-size: 28px;
  font-weight: bold;
  color: #333;
  margin: 0 0 16px 0;
}

.fail-message {
  font-size: 16px;
  color: #666;
  margin: 0 0 8px 0;
}

.fail-tip {
  font-size: 14px;
  color: #999;
  margin: 0 0 32px 0;
}

.fail-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.action-button {
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}

.primary-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.primary-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.secondary-button {
  background: #f5f5f5;
  color: #666;
}

.secondary-button:hover {
  background: #e8e8e8;
}

@media (max-width: 480px) {
  .fail-card {
    padding: 40px 24px;
  }
  
  .fail-title {
    font-size: 24px;
  }
}
</style>

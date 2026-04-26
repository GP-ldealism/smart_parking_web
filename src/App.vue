<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useUserStore } from './stores/user'
import { websocketClient } from './utils/websocket'
import { ConfigProvider, theme } from 'ant-design-vue'

const userStore = useUserStore()

// 主题色配置
const customTheme = {
  token: {
    colorPrimary: '#00C8CF',
    colorSuccess: '#4CAF50',
    colorWarning: '#FF9800',
    colorError: '#F44336',
    colorInfo: '#00C8CF',
    borderRadius: 6,
  },
  algorithm: theme.defaultAlgorithm
}

// 初始化用户状态
onMounted(() => {
  userStore.initUser()

  // 初始化WebSocket连接
  const token = localStorage.getItem('token')
  if (token) {
    console.log('初始化WebSocket连接，token:', token.substring(0, 10) + '...')
    websocketClient.options.token = token
    websocketClient.connect().catch(error => {
      console.error('WebSocket连接失败:', error)
    })
  } else {
    console.warn('未找到token，跳过WebSocket连接')
  }
})

onUnmounted(() => {
  websocketClient.disconnect()
})
</script>

<template>
  <a-config-provider :theme="customTheme">
    <router-view />
  </a-config-provider>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f5f7fa;
}

#app {
  width: 100%;
  height: 100vh;
}
</style>
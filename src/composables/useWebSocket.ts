/**
 * WebSocket Vue Composable
 * 
 * @author SmartParking
 * @since 2026-04-24
 */

import { ref, onMounted, onUnmounted, computed } from 'vue'
import { websocketClient, type WebSocketMessage, MessageTypes } from '@/utils/websocket'

export interface UseWebSocketOptions {
  autoConnect?: boolean
  userId?: number
  token?: string
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const { autoConnect = true, userId, token } = options

  // 响应式状态
  const isConnected = ref(false)
  const connectionError = ref<string | null>(null)
  const lastMessage = ref<WebSocketMessage | null>(null)

  // 计算属性
  const connectionStatus = computed(() => {
    if (isConnected.value) return '已连接'
    if (connectionError.value) return '连接错误'
    return '未连接'
  })

  // 连接WebSocket
  const connect = async () => {
    try {
      connectionError.value = null
      await websocketClient.connect()
      isConnected.value = true
    } catch (error) {
      console.error('WebSocket连接失败:', error)
      connectionError.value = error instanceof Error ? error.message : '连接失败'
      isConnected.value = false
    }
  }

  // 断开连接
  const disconnect = () => {
    websocketClient.disconnect()
    isConnected.value = false
    connectionError.value = null
  }

  // 发送消息
  const sendMessage = (type: string, data: any, targetUserId?: number) => {
    const message: WebSocketMessage = {
      type,
      data,
      targetUserId,
      timestamp: Date.now()
    }
    
    return websocketClient.send(message)
  }

  // 注册消息处理器
  const onMessage = (type: string, handler: (data: any) => void) => {
    websocketClient.onMessage(type, handler)
  }

  // 移除消息处理器
  const offMessage = (type: string, handler?: (data: any) => void) => {
    websocketClient.offMessage(type, handler)
  }

  // 监听连接状态
  const setupConnectionListeners = () => {
    // 监听连接状态变化
    const checkConnection = () => {
      isConnected.value = websocketClient.connected
    }

    // 定期检查连接状态
    const interval = setInterval(checkConnection, 1000)

    onUnmounted(() => {
      clearInterval(interval)
    })
  }

  // 生命周期钩子
  onMounted(() => {
    setupConnectionListeners()
    
    if (autoConnect) {
      connect()
    }
  })

  onUnmounted(() => {
    disconnect()
  })

  return {
    // 状态
    isConnected,
    connectionError,
    lastMessage,
    connectionStatus,
    
    // 方法
    connect,
    disconnect,
    sendMessage,
    onMessage,
    offMessage
  }
}

// 专门用于停车业务的WebSocket Composable
export function useParkingWebSocket(userId?: number) {
  const {
    isConnected,
    connectionError,
    sendMessage,
    onMessage,
    offMessage,
    connect,
    disconnect
  } = useWebSocket({ userId, autoConnect: true })

  // 停车场更新消息
  const onParkingLotUpdate = (handler: (data: any) => void) => {
    onMessage(MessageTypes.PARKING_LOT_UPDATE, handler)
  }

  // 推荐更新消息
  const onRecommendationUpdate = (handler: (data: any) => void) => {
    onMessage(MessageTypes.RECOMMENDATION_UPDATE, handler)
  }

  // 预测更新消息
  const onPredictionUpdate = (handler: (data: any) => void) => {
    onMessage(MessageTypes.PREDICTION_UPDATE, handler)
  }

  // 订单更新消息
  const onOrderUpdate = (handler: (data: any) => void) => {
    onMessage(MessageTypes.ORDER_UPDATE, handler)
  }

  // 支付更新消息
  const onPaymentUpdate = (handler: (data: any) => void) => {
    onMessage(MessageTypes.PAYMENT_UPDATE, handler)
  }

  // 系统通知
  const onSystemNotification = (handler: (data: any) => void) => {
    onMessage(MessageTypes.SYSTEM_NOTIFICATION, handler)
  }

  // 发送心跳
  const sendHeartbeat = () => {
    sendMessage(MessageTypes.HEARTBEAT, 'ping')
  }

  return {
    // 基础状态和方法
    isConnected,
    connectionError,
    sendMessage,
    connect,
    disconnect,
    
    // 停车业务相关的消息处理
    onParkingLotUpdate,
    onRecommendationUpdate,
    onPredictionUpdate,
    onOrderUpdate,
    onPaymentUpdate,
    onSystemNotification,
    sendHeartbeat,
    
    // 移除监听器
    offMessage
  }
}

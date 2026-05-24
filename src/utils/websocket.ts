/**
 * WebSocket 客户端工具类
 * 
 * @author SmartParking
 * @since 2026-04-24
 */

export interface WebSocketMessage {
  type: string
  data: any
  targetUserId?: number
  senderId?: number
  timestamp: number
  messageId?: string
}

export interface WebSocketOptions {
  url?: string
  userId?: number
  token?: string
  reconnectInterval?: number
  maxReconnectAttempts?: number
}

function getDefaultWebSocketUrl(): string {
  if (typeof window === 'undefined') {
    return 'ws://localhost:8081/websocket'
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/websocket`
}

export class WebSocketClient {
  private ws: WebSocket | null = null
  private options: Required<WebSocketOptions>
  private reconnectAttempts = 0
  private reconnectTimer: number | null = null
  private heartbeatTimer: number | null = null
  private messageHandlers: Map<string, ((data: any) => void)[]> = new Map()
  private isConnected = false

  constructor(options: WebSocketOptions = {}) {
    this.options = {
      // 本地
      url: options.url || `ws://localhost:8081/websocket`,
      // url: options.url || getDefaultWebSocketUrl(),
      // url: options.url || `ws://106.12.212.167:10087/api/ws`,
      userId: options.userId || 0,
      token: options.token || '',
      reconnectInterval: options.reconnectInterval || 3000,
      maxReconnectAttempts: options.maxReconnectAttempts || 5
    }
  }

  /**
   * 连接WebSocket
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // 构建带token的URL
        let url = this.options.url
        if (this.options.token) {
          url += `?token=${this.options.token}`
        }
        console.log('正在连接WebSocket:', url)
        
        this.ws = new WebSocket(url)
        
        this.ws.onopen = () => {
          console.log('WebSocket 连接成功')
          this.isConnected = true
          this.reconnectAttempts = 0
          this.startHeartbeat()
          resolve()
        }

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data)
        }

        this.ws.onclose = (event) => {
          console.log('WebSocket 连接关闭', event)
          this.isConnected = false
          this.stopHeartbeat()
          this.handleReconnect()
        }

        this.ws.onerror = (error) => {
          console.error('WebSocket 错误', error)
          reject(error)
        }
      } catch (error) {
        reject(error)
      }
    })
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    this.stopReconnect()
    this.stopHeartbeat()
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.isConnected = false
  }

  /**
   * 发送消息
   */
  send(message: WebSocketMessage): boolean {
    if (!this.isConnected || !this.ws) {
      console.warn('WebSocket 未连接，无法发送消息')
      return false
    }

    try {
      const messageWithId = {
        ...message,
        messageId: message.messageId || this.generateMessageId(),
        senderId: this.options.userId,
        timestamp: Date.now()
      }
      
      this.ws.send(JSON.stringify(messageWithId))
      return true
    } catch (error) {
      console.error('发送消息失败', error)
      return false
    }
  }

  /**
   * 注册消息处理器
   */
  onMessage(type: string, handler: (data: any) => void): void {
    if (!this.messageHandlers.has(type)) {
      this.messageHandlers.set(type, [])
    }
    this.messageHandlers.get(type)!.push(handler)
  }

  /**
   * 移除消息处理器
   */
  offMessage(type: string, handler?: (data: any) => void): void {
    if (!this.messageHandlers.has(type)) return
    
    if (handler) {
      const handlers = this.messageHandlers.get(type)!
      const index = handlers.indexOf(handler)
      if (index > -1) {
        handlers.splice(index, 1)
      }
    } else {
      this.messageHandlers.delete(type)
    }
  }

  /**
   * 处理接收到的消息
   */
  private handleMessage(data: string): void {
    try {
      const message: WebSocketMessage = JSON.parse(data)
      console.log('收到WebSocket消息:', message)

      const handlers = this.messageHandlers.get(message.type)
      if (handlers) {
        handlers.forEach(handler => {
          try {
            handler(message.data)
          } catch (error) {
            console.error('消息处理器执行失败:', error)
          }
        })
      } else {
        console.warn('未找到消息类型处理器:', message.type)
      }
    } catch (error) {
      console.error('解析消息失败:', error)
    }
  }

  /**
   * 处理重连
   */
  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.options.maxReconnectAttempts) {
      console.error('达到最大重连次数，停止重连')
      return
    }

    this.reconnectAttempts++
    console.log(`尝试重连 (${this.reconnectAttempts}/${this.options.maxReconnectAttempts})`)

    this.reconnectTimer = setTimeout(() => {
      this.connect().catch(error => {
        console.error('重连失败:', error)
      })
    }, this.options.reconnectInterval)
  }

  /**
   * 停止重连
   */
  private stopReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  /**
   * 开始心跳
   */
  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      this.send({
        type: 'heartbeat',
        data: 'ping',
        timestamp: Date.now()
      })
    }, 30000) // 30秒心跳
  }

  /**
   * 停止心跳
   */
  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  /**
   * 生成消息ID
   */
  private generateMessageId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  /**
   * 获取连接状态
   */
  get connected(): boolean {
    return this.isConnected
  }
}

// 创建全局WebSocket实例
export const websocketClient = new WebSocketClient()

// 消息类型常量
export const MessageTypes = {
  PARKING_LOT_UPDATE: 'parking_lot_update',
  RECOMMENDATION_UPDATE: 'recommendation_update',
  PREDICTION_UPDATE: 'prediction_update',
  ORDER_UPDATE: 'order_update',
  PAYMENT_UPDATE: 'payment_update',
  SYSTEM_NOTIFICATION: 'system_notification',
  HEARTBEAT: 'heartbeat',
  ERROR: 'error'
} as const

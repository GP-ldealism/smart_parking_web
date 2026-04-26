import { createRouter, createWebHistory } from 'vue-router'

// 路由配置
const routes = [
  // 公共路由
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginView.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('../views/RegisterView.vue'),
    meta: { requiresAuth: false }
  },
  
  // 认证路由
  {
    path: '/',
    component: () => import('../components/Layout.vue'),
    meta: { requiresAuth: true },
    children: [
      // 仪表盘
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/DashboardView.vue')
      },
      
      // 停车场管理
      {
        path: 'parking-lots',
        name: 'ParkingLots',
        component: () => import('../views/ParkingLotsView.vue')
      },
      {
        path: 'parkingLots/:id',
        name: 'ParkingLotDetail',
        component: () => import('../views/ParkingLotDetailView.vue')
      },
      
      // 订单管理
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('../views/OrdersView.vue')
      },
      {
        path: 'orders/:id',
        name: 'OrderDetail',
        component: () => import('../views/OrderDetailView.vue')
      },

      // 智能推荐我的车辆
      {
        path: 'my-vehicles',
        name: 'MyVehicles',
        component: () => import('../views/MyVehiclesView.vue')
      },
      // 智能推荐
      {
        path: 'recommendations',
        name: 'Recommendations',
        component: () => import('../views/RecommendationsView.vue')
      },
      
      // 预测分析
      {
        path: 'predictions',
        name: 'Predictions',
        component: () => import('../views/PredictionsView.vue')
      },
      
      // 优惠券
      {
        path: 'coupons',
        name: 'Coupons',
        component: () => import('../views/CouponsView.vue')
      },
      
      // 消息通知
      {
        path: 'notifications',
        name: 'Notifications',
        component: () => import('../views/NotificationsView.vue')
      },
      
      // 个人中心
      {
        path: 'user/profile',
        name: 'UserProfile',
        component: () => import('../views/UserProfileView.vue')
      },
      {
        path: 'user/plates',
        name: 'UserPlates',
        component: () => import('../views/UserPlatesView.vue')
      },
      {
        path: 'user/preferences',
        name: 'UserPreferences',
        component: () => import('../views/UserPreferencesView.vue')
      },
      
      // 系统管理
      {
        path: 'admin/users',
        name: 'AdminUsers',
        component: () => import('../views/admin/AdminUsersView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'admin/parking-lots',
        name: 'AdminParkingLots',
        component: () => import('../views/admin/AdminParkingLotsView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'admin/plates',
        name: 'AdminPlates',
        component: () => import('../views/admin/AdminPlatesView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'admin/coupons',
        name: 'AdminCoupons',
        component: () => import('../views/admin/AdminCouponsView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'admin/logs',
        name: 'AdminLogs',
        component: () => import('../views/admin/AdminLogsView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'admin/blacklist',
        name: 'AdminBlacklist',
        component: () => import('../views/admin/AdminBlacklistView.vue'),
        meta: { requiresAdmin: true }
      },
    ]
  },
  
  // 404
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/DashboardView.vue'),
    meta: { requiresAuth: false }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

// 导航守卫
router.beforeEach((to, from, next) => {
  const requiresAuth = to.meta.requiresAuth !== false
  const requiresAdmin = to.meta.requiresAdmin === true
  const token = localStorage.getItem('token')
  const userStr = localStorage.getItem('user')
  const user = userStr ? JSON.parse(userStr) : null
  
  if (requiresAuth && !token) {
    // 需要认证但没有token，重定向到登录页
    next({ name: 'Login' })
  } else if (requiresAdmin && (!user || user.role !== 1)) {
    // 需要管理员权限但用户不是管理员，重定向到首页
    next({ name: 'Dashboard' })
  } else if (!requiresAuth && token && (to.name === 'Login' || to.name === 'Register')) {
    // 已登录但访问登录/注册页，重定向到首页
    next({ name: 'Dashboard' })
  } else {
    next()
  }
})

export default router

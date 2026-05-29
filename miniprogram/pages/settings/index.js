const wechatAuth = require('../../utils/wechat-auth')

Page({
  data: {
    isChecking: false,
    isLoggingIn: false,
    isRefreshingMe: false,
    service: {
      baseUrl: wechatAuth.API_CONFIG.baseUrl,
      statusText: '待检查',
      configuredText: '未知',
      appIdText: '未知'
    },
    session: {
      tokenText: '未建立',
      expiresText: '无',
      userText: '未登录'
    }
  },

  onLoad() {
    this.refreshSessionStatus()
    this.onCheckHealth()
  },

  onShow() {
    this.refreshSessionStatus()
  },

  refreshSessionStatus() {
    const status = wechatAuth.getSessionStatus()
    const user = status.user
    this.setData({
      session: {
        tokenText: status.tokenText,
        expiresText: status.expiresText,
        userText: user ? `${user.maskedOpenId || user.id}` : '未登录'
      }
    })
  },

  onCheckHealth() {
    this.setData({ isChecking: true })

    wechatAuth.healthCheck()
      .then((payload) => {
        this.setData({
          service: {
            baseUrl: wechatAuth.API_CONFIG.baseUrl,
            statusText: payload.ok ? 'BFF 已连接' : 'BFF 异常',
            configuredText: payload.wechatConfigured ? '已配置' : '缺少 AppID 或 AppSecret',
            appIdText: payload.appId || '未配置'
          }
        })
      })
      .catch((error) => {
        this.setData({
          service: {
            baseUrl: wechatAuth.API_CONFIG.baseUrl,
            statusText: error.message || 'BFF 连接失败',
            configuredText: '未知',
            appIdText: '未知'
          }
        })
      })
      .finally(() => {
        this.setData({ isChecking: false })
      })
  },

  onLogin() {
    this.setData({ isLoggingIn: true })

    wechatAuth.ensureLogin({ force: true })
      .then(() => {
        this.refreshSessionStatus()
        wx.showToast({ title: '登录态已刷新', icon: 'success' })
      })
      .catch((error) => {
        wx.showModal({
          title: '微信登录失败',
          content: error.message || '请检查 BFF 是否已启动',
          showCancel: false
        })
      })
      .finally(() => {
        this.setData({ isLoggingIn: false })
      })
  },

  onRefreshMe() {
    this.setData({ isRefreshingMe: true })

    wechatAuth.refreshMe()
      .then(() => {
        this.refreshSessionStatus()
        wx.showToast({ title: '用户信息已刷新', icon: 'success' })
      })
      .catch((error) => {
        wx.showModal({
          title: '读取失败',
          content: error.message || '请先完成微信登录',
          showCancel: false
        })
      })
      .finally(() => {
        this.setData({ isRefreshingMe: false })
      })
  },

  onClearSession() {
    wechatAuth.clearSession()
    this.refreshSessionStatus()
    wx.showToast({ title: '本地登录态已清除', icon: 'none' })
  }
})

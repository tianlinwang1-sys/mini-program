const wechatAuth = require('../../utils/wechat-auth')

Page({
  data: {
    navTotalHeight: 88,
    isLoggingIn: false,
    isSyncingProfile: false,
    isSyncingPhone: false,
    user: {
      avatarUrl: '/assets/brand-logo.png',
      nickName: '未登录',
      subtitle: '点击授权登录微信',
      isAuthed: false,
      hasProfile: false,
      hasPhone: false,
      phoneText: '未绑定手机号'
    },
    authStatusText: '未登录'
  },

  onLoad() {
    const info = wx.getSystemInfoSync()
    const statusBarHeight = info.statusBarHeight || 0
    let navBarHeight = 44

    if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
      const menu = wx.getMenuButtonBoundingClientRect()
      const topGap = Math.max(0, menu.top - statusBarHeight)
      navBarHeight = menu.height + topGap * 2
    }

    this.setData({
      navTotalHeight: statusBarHeight + navBarHeight
    })

    this.refreshUser()
  },

  onShow() {
    this.refreshUser()
  },

  refreshUser() {
    const user = wechatAuth.getDisplayUser()
    this.setData({
      user,
      authStatusText: user.isAuthed ? '微信登录态已建立' : '未登录'
    })
  },

  onWechatLogin() {
    this.setData({ isLoggingIn: true })

    wechatAuth.ensureLogin({ force: true })
      .then(() => {
        this.refreshUser()
        wx.showToast({ title: '微信登录成功', icon: 'success' })
      })
      .catch((error) => {
        wx.showModal({
          title: '微信登录失败',
          content: error.message || '请检查服务端配置与网络',
          showCancel: false
        })
      })
      .finally(() => {
        this.setData({ isLoggingIn: false })
      })
  },

  onGetProfile() {
    this.setData({ isSyncingProfile: true })

    wechatAuth.syncUserProfile({ desc: '用于展示头像和昵称' })
      .then(() => {
        this.refreshUser()
        wx.showToast({ title: '资料已同步', icon: 'success' })
      })
      .catch((error) => {
        wx.showModal({
          title: '资料授权失败',
          content: error.message || '请稍后重试',
          showCancel: false
        })
      })
      .finally(() => {
        this.setData({ isSyncingProfile: false })
      })
  },

  onGetPhoneNumber(event) {
    this.setData({ isSyncingPhone: true })

    wechatAuth.syncPhoneNumber(event)
      .then(() => {
        this.refreshUser()
        wx.showToast({ title: '手机号已绑定', icon: 'success' })
      })
      .catch((error) => {
        wx.showModal({
          title: '手机号授权失败',
          content: error.message || '请确认小程序已完成认证并开通手机号能力',
          showCancel: false
        })
      })
      .finally(() => {
        this.setData({ isSyncingPhone: false })
      })
  },

  onEditProfile() {
    this.onGetProfile()
  },

  onLogout() {
    wechatAuth.clearSession()
    this.refreshUser()
    wx.showToast({ title: '已退出本地登录', icon: 'none' })
  }
})

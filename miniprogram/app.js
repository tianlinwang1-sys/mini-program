const { consumeMobenAuthorizationReturn } = require('./utils/moben-auth')
const wechatAuth = require('./utils/wechat-auth')

App({
  globalData: {
    launchOptions: null,
    wechatSession: null,
    mobenAuthorizationResult: null
  },

  onLaunch(options) {
    this.globalData.launchOptions = options || null
    this.bootstrapWechatLogin()
  },

  onShow(options) {
    if (options) {
      this.globalData.launchOptions = options
    }

    const referrerInfo = options && options.referrerInfo
    const extraData = referrerInfo && referrerInfo.extraData
    const result = consumeMobenAuthorizationReturn(extraData)

    if (!result) return

    this.globalData.mobenAuthorizationResult = result

    if (result.status === 'authorized') {
      wx.showToast({ title: '设备授权已返回', icon: 'success' })
      return
    }

    wx.showToast({ title: result.statusText || '授权未完成', icon: 'none' })
  },

  bootstrapWechatLogin() {
    wechatAuth.ensureLogin()
      .then((session) => {
        this.globalData.wechatSession = session
      })
      .catch((error) => {
        console.warn('[wechat-auth] silent login failed:', error.message || error)
      })
  }
})

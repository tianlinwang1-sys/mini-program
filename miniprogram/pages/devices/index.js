const mobenAuth = require('../../utils/moben-auth')

function formatTime(timestamp) {
  if (!timestamp) return '待服务端同步'

  const date = new Date(timestamp)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function normalizeDevice(device) {
  const code = device.authorizationCode || device.grantCode || ''

  return {
    id: device.id || device.clientId || code || 'moben-device',
    name: device.name || '墨本授权设备',
    model: device.model || '待服务端同步',
    boundAtText: formatTime(device.receivedAt)
  }
}

Page({
  data: {
    isLaunching: false,
    hasDevices: false,
    deviceCountText: '0 台设备',
    devices: []
  },

  onLoad() {
    this.refreshDeviceList()
  },

  onShow() {
    this.refreshDeviceList()
  },

  refreshDeviceList() {
    const pending = mobenAuth.readPendingAuthorization()
    const result = mobenAuth.readAuthorizationResult()
    const now = Date.now()
    const devices = this.buildConnectedDevices(result)

    if (pending && pending.expiresAt <= now) {
      mobenAuth.clearPendingAuthorization()
    }

    if (devices.length > 0) {
      this.setData({
        hasDevices: true,
        devices,
        deviceCountText: `${devices.length} 台设备`
      })
      return
    }

    this.setData({
      hasDevices: false,
      devices: [],
      deviceCountText: '0 台设备'
    })
  },

  buildConnectedDevices(result) {
    const connectedDevices = mobenAuth.readConnectedDevices()
    if (connectedDevices.length > 0) {
      return connectedDevices.map(normalizeDevice)
    }

    if (!result || result.status !== 'authorized') return []

    const device = result.device || {}
    const clientId = device.clientId || result.clientId || device.id || ''

    return [normalizeDevice({
      id: device.id || clientId || result.authorizationCode,
      clientId,
      name: device.name || '墨本授权设备',
      model: device.model || '待服务端同步',
      authorizationCode: result.authorizationCode || result.grantCode,
      receivedAt: result.receivedAt
    })]
  },

  onAddDevice() {
    const pending = mobenAuth.createPendingAuthorization()
    const path = mobenAuth.buildAuthorizePath(pending.state)
    const extraData = mobenAuth.buildAuthorizeExtraData(pending.state)

    this.setData({ isLaunching: true })

    if (!mobenAuth.isMobenAppIdConfigured()) {
      mobenAuth.clearPendingAuthorization()
      this.setData({ isLaunching: false })
      wx.showModal({
        title: '需要配置墨本 AppID',
        content: '请将 utils/moben-auth.js 中的 MOBEN_AUTH_CONFIG.appId 替换为墨本小程序真实 AppID。',
        showCancel: false
      })
      this.refreshDeviceList()
      return
    }

    wx.navigateToMiniProgram({
      appId: mobenAuth.MOBEN_AUTH_CONFIG.appId,
      path,
      extraData,
      success: () => {
        this.setData({ isLaunching: false })
        this.refreshDeviceList()
      },
      fail: (err) => {
        mobenAuth.clearPendingAuthorization()
        this.setData({ isLaunching: false })
        this.refreshDeviceList()
        wx.showModal({
          title: '跳转失败',
          content: (err && err.errMsg) || '无法打开墨本小程序，请检查 AppID 与授权页路径。',
          showCancel: false
        })
      }
    })
  }
})

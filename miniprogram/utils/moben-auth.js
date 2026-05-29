const STORAGE_KEYS = {
  pending: 'moben:pendingAuthorization',
  result: 'moben:authorizationResult',
  devices: 'moben:connectedDevices'
}

const MOBEN_AUTH_CONFIG = {
  appId: 'wxff419fee6c58f91f',
  partnerId: 'zhipu',
  path: 'pages/partner-authorize/partner-authorize',
  callbackAppId: 'wx5fe00527f7b9ff6c'
}

function isMobenAppIdConfigured() {
  return /^wx[a-z0-9]{16}$/i.test(MOBEN_AUTH_CONFIG.appId)
}

function createState() {
  const random = Math.random().toString(36).slice(2, 10)
  return `zhipu_${Date.now()}_${random}`
}

function buildAuthorizePath(state) {
  const query = `partnerId=${encodeURIComponent(MOBEN_AUTH_CONFIG.partnerId)}&state=${encodeURIComponent(state)}`
  return `${MOBEN_AUTH_CONFIG.path}?${query}`
}

function buildAuthorizeExtraData(state) {
  return {
    purpose: 'bind_grant',
    partnerId: MOBEN_AUTH_CONFIG.partnerId,
    state,
    callbackAppId: MOBEN_AUTH_CONFIG.callbackAppId
  }
}

function createPendingAuthorization() {
  const now = Date.now()
  const pending = {
    state: createState(),
    status: 'pending',
    createdAt: now,
    expiresAt: now + 10 * 60 * 1000
  }
  wx.setStorageSync(STORAGE_KEYS.pending, pending)
  return pending
}

function readPendingAuthorization() {
  return wx.getStorageSync(STORAGE_KEYS.pending) || null
}

function clearPendingAuthorization() {
  wx.removeStorageSync(STORAGE_KEYS.pending)
}

function readAuthorizationResult() {
  return wx.getStorageSync(STORAGE_KEYS.result) || null
}

function saveAuthorizationResult(result) {
  wx.setStorageSync(STORAGE_KEYS.result, result)
  return result
}

function clearAuthorizationResult() {
  wx.removeStorageSync(STORAGE_KEYS.result)
}

function readConnectedDevices() {
  const devices = wx.getStorageSync(STORAGE_KEYS.devices)
  return Array.isArray(devices) ? devices : []
}

function upsertConnectedDevice(device) {
  const id = device.id || device.clientId || device.authorizationCode
  const devices = readConnectedDevices()
  const nextDevice = Object.assign({}, device, { id })
  const index = devices.findIndex((item) => item.id === id)

  if (index >= 0) {
    devices[index] = Object.assign({}, devices[index], nextDevice)
  } else {
    devices.unshift(nextDevice)
  }

  wx.setStorageSync(STORAGE_KEYS.devices, devices)
  return devices
}

function clearConnectedDevices() {
  wx.removeStorageSync(STORAGE_KEYS.devices)
}

function isAuthorizationReturn(extraData) {
  if (!extraData) return false
  return Boolean(
    extraData.authorization_code ||
    extraData.grant_code ||
    extraData.state
  )
}

function consumeMobenAuthorizationReturn(extraData) {
  if (!isAuthorizationReturn(extraData)) return null

  const pending = readPendingAuthorization()
  const code = extraData.authorization_code || extraData.grant_code || ''
  const isSuccess = extraData.success === true || Boolean(code)
  const now = Date.now()

  if (!isSuccess) {
    clearPendingAuthorization()
    return saveAuthorizationResult({
      status: 'cancelled',
      statusText: '授权未完成',
      message: extraData.message || '用户取消或墨本授权未完成',
      receivedAt: now
    })
  }

  if (!pending) {
    return saveAuthorizationResult({
      status: 'failed',
      statusText: '授权校验失败',
      message: '本地没有待校验的授权 state，请重新添加设备',
      receivedAt: now
    })
  }

  if (pending.expiresAt < now) {
    clearPendingAuthorization()
    return saveAuthorizationResult({
      status: 'expired',
      statusText: '授权已过期',
      message: 'authorization_code 有效期较短，请重新添加设备',
      receivedAt: now
    })
  }

  if (extraData.state !== pending.state) {
    clearPendingAuthorization()
    return saveAuthorizationResult({
      status: 'failed',
      statusText: '授权校验失败',
      message: '回跳 state 与本次发起授权不一致',
      receivedAt: now
    })
  }

  if (!code) {
    clearPendingAuthorization()
    return saveAuthorizationResult({
      status: 'failed',
      statusText: '授权失败',
      message: '墨本回跳未携带 authorization_code',
      receivedAt: now
    })
  }

  clearPendingAuthorization()
  const clientId = extraData.clientId || extraData.device_id || extraData.moben_device_id || ''
  const deviceName = extraData.device_name || extraData.deviceName || '墨本授权设备'
  const result = {
    status: 'authorized',
    statusText: '已获取授权 code',
    message: '已完成回跳，等待服务端用 code 换取 accessToken 并同步设备信息',
    authorizationCode: code,
    clientId,
    state: extraData.state,
    receivedAt: now,
    device: {
      id: clientId || code,
      clientId,
      name: deviceName,
      model: extraData.model || extraData.device_model || '待服务端同步',
      firmware: extraData.firmware || extraData.firmware_version || '待服务端同步',
      status: '已连接'
    }
  }

  saveAuthorizationResult(result)
  upsertConnectedDevice({
    id: result.device.id,
    clientId,
    name: result.device.name,
    model: result.device.model,
    firmware: result.device.firmware,
    status: result.device.status,
    authorizationCode: code,
    receivedAt: now
  })

  return result
}

function clearAllAuthorizationState() {
  clearPendingAuthorization()
  clearAuthorizationResult()
  clearConnectedDevices()
}

module.exports = {
  MOBEN_AUTH_CONFIG,
  STORAGE_KEYS,
  buildAuthorizeExtraData,
  buildAuthorizePath,
  clearAllAuthorizationState,
  clearPendingAuthorization,
  consumeMobenAuthorizationReturn,
  createPendingAuthorization,
  isMobenAppIdConfigured,
  readConnectedDevices,
  readAuthorizationResult,
  readPendingAuthorization
}

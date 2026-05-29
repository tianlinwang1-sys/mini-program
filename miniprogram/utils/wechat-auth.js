const API_CONFIG = {
  baseUrl: 'http://127.0.0.1:8787',
  profileDesc: '用于完善家长端身份资料',
  storageKeys: {
    session: 'wechat:session'
  }
}

function readSession() {
  return wx.getStorageSync(API_CONFIG.storageKeys.session) || null
}

function saveSession(session) {
  wx.setStorageSync(API_CONFIG.storageKeys.session, session)
  return session
}

function clearSession() {
  wx.removeStorageSync(API_CONFIG.storageKeys.session)
}

function formatExpiresAt(expiresAt) {
  if (!expiresAt) return ''

  const date = new Date(expiresAt)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function getSessionStatus() {
  const session = readSession()

  if (!session || !session.token) {
    return {
      isAuthed: false,
      tokenText: '未建立',
      expiresText: '无'
    }
  }

  const expired = session.expiresAt <= Date.now()
  return {
    isAuthed: !expired,
    tokenText: expired ? '已过期' : '有效',
    expiresText: formatExpiresAt(session.expiresAt),
    user: session.user || null
  }
}

function getToken() {
  const session = readSession()
  return session && session.token ? session.token : ''
}

function request(path, options) {
  const opts = options || {}

  return new Promise((resolve, reject) => {
    const header = Object.assign(
      {
        'Content-Type': 'application/json'
      },
      opts.header || {}
    )

    if (opts.auth !== false) {
      const token = getToken()
      if (token) {
        header.Authorization = `Bearer ${token}`
      }
    }

    wx.request({
      url: `${API_CONFIG.baseUrl}${path}`,
      method: opts.method || 'GET',
      data: opts.data || {},
      header,
      success: (res) => {
        const data = res.data || {}
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(data)
          return
        }

        const error = new Error(
          (data.error && data.error.message) ||
            data.message ||
            `请求失败：${res.statusCode}`
        )
        error.code = data.error && data.error.code
        error.response = data
        reject(error)
      },
      fail: (error) => {
        reject(new Error((error && error.errMsg) || '网络请求失败'))
      }
    })
  })
}

function wxLogin() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => {
        if (!res.code) {
          reject(new Error('wx.login 未返回 code'))
          return
        }
        resolve(res.code)
      },
      fail: (error) => {
        reject(new Error((error && error.errMsg) || 'wx.login 调用失败'))
      }
    })
  })
}

function getLaunchContext(extra) {
  const app = typeof getApp === 'function' ? getApp() : null
  const launchOptions = app && app.globalData ? app.globalData.launchOptions : null
  return Object.assign(
    {
      scene: launchOptions && launchOptions.scene,
      launchOptions
    },
    extra || {}
  )
}

function normalizeSession(payload) {
  const expiresAt = Date.now() + Number(payload.expiresIn || 0) * 1000
  return {
    token: payload.token,
    tokenType: payload.tokenType || 'Bearer',
    expiresIn: payload.expiresIn || 0,
    expiresAt,
    user: payload.user || null,
    loggedInAt: Date.now()
  }
}

async function login(extra) {
  const code = await wxLogin()
  const payload = await request('/api/wechat/login', {
    method: 'POST',
    auth: false,
    data: Object.assign({ code }, getLaunchContext(extra))
  })
  return saveSession(normalizeSession(payload))
}

async function ensureLogin(options) {
  const opts = options || {}
  const session = readSession()

  if (!opts.force && session && session.token && session.expiresAt > Date.now() + 60 * 1000) {
    return session
  }

  return login(opts.extra)
}

function getUserProfile(desc) {
  return new Promise((resolve, reject) => {
    if (!wx.getUserProfile) {
      reject(new Error('当前基础库不支持 wx.getUserProfile'))
      return
    }

    wx.getUserProfile({
      desc: desc || API_CONFIG.profileDesc,
      success: resolve,
      fail: (error) => {
        reject(new Error((error && error.errMsg) || '已取消授权'))
      }
    })
  })
}

async function syncUserProfile(options) {
  const opts = options || {}
  await ensureLogin()
  const profileResult = await getUserProfile(opts.desc)
  const payload = await request('/api/wechat/profile', {
    method: 'POST',
    data: {
      userInfo: profileResult.userInfo,
      rawData: profileResult.rawData,
      signature: profileResult.signature
    }
  })
  const current = readSession() || {}
  return saveSession(Object.assign({}, current, { user: payload.user }))
}

async function syncPhoneNumber(event) {
  const detail = event && event.detail ? event.detail : {}

  if (detail.errMsg && detail.errMsg.indexOf('ok') < 0) {
    throw new Error('已取消手机号授权')
  }
  if (!detail.code) {
    throw new Error('当前微信基础库未返回手机号授权 code')
  }

  await ensureLogin()
  const payload = await request('/api/wechat/phone', {
    method: 'POST',
    data: { code: detail.code }
  })
  const current = readSession() || {}
  return saveSession(Object.assign({}, current, { user: payload.user }))
}

async function refreshMe() {
  const payload = await request('/api/me')
  const current = readSession() || {}
  return saveSession(Object.assign({}, current, { user: payload.user }))
}

async function healthCheck() {
  return request('/api/health', { auth: false })
}

function getDisplayUser() {
  const session = readSession()
  const user = session && session.user ? session.user : null
  const profile = user && user.profile ? user.profile : {}
  const phone = user && user.phone ? user.phone : null

  return {
    avatarUrl: profile.avatarUrl || '/assets/brand-logo.png',
    nickName: profile.nickName || (user ? '微信用户' : '未登录'),
    subtitle: user ? `微信已登录 · ${user.maskedOpenId || 'openid 已绑定'}` : '点击授权登录微信',
    isAuthed: Boolean(user),
    hasProfile: Boolean(profile.nickName || profile.avatarUrl),
    hasPhone: Boolean(phone && phone.phoneNumber),
    phoneText: phone && phone.phoneNumber ? phone.phoneNumber : '未绑定手机号'
  }
}

module.exports = {
  API_CONFIG,
  clearSession,
  ensureLogin,
  getDisplayUser,
  getSessionStatus,
  healthCheck,
  login,
  readSession,
  refreshMe,
  syncPhoneNumber,
  syncUserProfile
}

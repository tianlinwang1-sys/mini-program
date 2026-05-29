const http = require('http')
const https = require('https')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const ROOT_DIR = __dirname
const DATA_DIR = path.join(ROOT_DIR, '.data')
const USERS_FILE = path.join(DATA_DIR, 'wechat-users.json')
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60
const ACCESS_TOKEN_REFRESH_WINDOW = 5 * 60 * 1000

let cachedAccessToken = null

loadDotEnv(path.join(ROOT_DIR, '.env'))

const config = {
  port: Number(process.env.PORT || 8787),
  appId: process.env.WECHAT_MINIAPP_APPID || '',
  appSecret: process.env.WECHAT_MINIAPP_SECRET || '',
  sessionSecret: process.env.SERVER_SESSION_SECRET || 'dev-only-change-me',
  allowedOrigin: process.env.ALLOWED_ORIGIN || '*'
}

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return

  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  lines.forEach((line) => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) return

    const index = trimmed.indexOf('=')
    if (index < 0) return

    const key = trimmed.slice(0, index).trim()
    let value = trimmed.slice(index + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (!process.env[key]) {
      process.env[key] = value
    }
  })
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

function readUsers() {
  ensureDataDir()
  if (!fs.existsSync(USERS_FILE)) return []

  try {
    const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn('[wechat-auth] users file is invalid, starting empty:', error.message)
    return []
  }
}

function writeUsers(users) {
  ensureDataDir()
  fs.writeFileSync(USERS_FILE, `${JSON.stringify(users, null, 2)}\n`)
}

function nowIso() {
  return new Date().toISOString()
}

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function base64UrlJson(data) {
  return base64Url(JSON.stringify(data))
}

function fromBase64Url(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  return Buffer.from(padded, 'base64').toString('utf8')
}

function sign(input) {
  return base64Url(crypto.createHmac('sha256', config.sessionSecret).update(input).digest())
}

function createSessionToken(userId) {
  const issuedAt = Math.floor(Date.now() / 1000)
  const payload = {
    sub: userId,
    iat: issuedAt,
    exp: issuedAt + TOKEN_TTL_SECONDS
  }
  const header = { alg: 'HS256', typ: 'JWT' }
  const body = `${base64UrlJson(header)}.${base64UrlJson(payload)}`

  return `${body}.${sign(body)}`
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') {
    throw createHttpError(401, 'MISSING_TOKEN', '请先完成微信登录')
  }

  const parts = token.split('.')
  if (parts.length !== 3) {
    throw createHttpError(401, 'INVALID_TOKEN', '登录态格式无效')
  }

  const body = `${parts[0]}.${parts[1]}`
  if (sign(body) !== parts[2]) {
    throw createHttpError(401, 'INVALID_TOKEN', '登录态签名无效')
  }

  const payload = JSON.parse(fromBase64Url(parts[1]))
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
    throw createHttpError(401, 'TOKEN_EXPIRED', '登录态已过期')
  }

  return payload
}

function userIdFromOpenId(openid) {
  return crypto.createHash('sha256').update(`wx:${openid}`).digest('hex').slice(0, 24)
}

function maskOpenId(openid) {
  if (!openid || openid.length <= 10) return openid || ''
  return `${openid.slice(0, 4)}...${openid.slice(-4)}`
}

function maskPhone(phone) {
  if (!phone || phone.length < 7) return phone || ''
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}

function sanitizeProfile(profile) {
  if (!profile || typeof profile !== 'object') return {}

  return {
    nickName: String(profile.nickName || '').slice(0, 64),
    avatarUrl: String(profile.avatarUrl || '').slice(0, 512),
    gender: profile.gender || 0,
    country: String(profile.country || '').slice(0, 64),
    province: String(profile.province || '').slice(0, 64),
    city: String(profile.city || '').slice(0, 64),
    language: String(profile.language || '').slice(0, 32)
  }
}

function publicUser(user) {
  return {
    id: user.id,
    maskedOpenId: maskOpenId(user.openid),
    hasUnionId: Boolean(user.unionid),
    profile: user.profile || null,
    phone: user.phone ? Object.assign({}, user.phone, { phoneNumber: maskPhone(user.phone.phoneNumber) }) : null,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt
  }
}

function createHttpError(status, code, message, details) {
  const error = new Error(message)
  error.status = status
  error.code = code
  error.details = details
  return error
}

function requireWechatConfig() {
  if (!config.appId || !config.appSecret) {
    throw createHttpError(
      500,
      'WECHAT_CONFIG_MISSING',
      '服务端缺少 WECHAT_MINIAPP_APPID 或 WECHAT_MINIAPP_SECRET'
    )
  }
}

function httpsJson(method, url, body) {
  return new Promise((resolve, reject) => {
    const urlObject = new URL(url)
    const payload = body ? JSON.stringify(body) : ''
    const request = https.request(
      {
        method,
        hostname: urlObject.hostname,
        path: `${urlObject.pathname}${urlObject.search}`,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        },
        timeout: 10000
      },
      (response) => {
        let raw = ''
        response.setEncoding('utf8')
        response.on('data', (chunk) => {
          raw += chunk
        })
        response.on('end', () => {
          try {
            const json = raw ? JSON.parse(raw) : {}
            resolve(json)
          } catch (error) {
            reject(createHttpError(502, 'WECHAT_BAD_RESPONSE', '微信接口返回无法解析', raw))
          }
        })
      }
    )

    request.on('timeout', () => {
      request.destroy(createHttpError(504, 'WECHAT_TIMEOUT', '微信接口请求超时'))
    })
    request.on('error', reject)

    if (payload) request.write(payload)
    request.end()
  })
}

async function code2Session(code) {
  requireWechatConfig()

  const query = new URLSearchParams({
    appid: config.appId,
    secret: config.appSecret,
    js_code: code,
    grant_type: 'authorization_code'
  })
  const result = await httpsJson('GET', `https://api.weixin.qq.com/sns/jscode2session?${query.toString()}`)

  if (result.errcode) {
    throw createHttpError(401, 'WECHAT_CODE2SESSION_FAILED', result.errmsg || '微信登录失败', result)
  }
  if (!result.openid || !result.session_key) {
    throw createHttpError(502, 'WECHAT_CODE2SESSION_BAD_RESPONSE', '微信登录返回缺少 openid/session_key', result)
  }

  return result
}

async function getAccessToken() {
  requireWechatConfig()

  if (
    cachedAccessToken &&
    cachedAccessToken.value &&
    cachedAccessToken.expiresAt - Date.now() > ACCESS_TOKEN_REFRESH_WINDOW
  ) {
    return cachedAccessToken.value
  }

  const query = new URLSearchParams({
    grant_type: 'client_credential',
    appid: config.appId,
    secret: config.appSecret
  })
  const result = await httpsJson('GET', `https://api.weixin.qq.com/cgi-bin/token?${query.toString()}`)

  if (result.errcode) {
    throw createHttpError(502, 'WECHAT_ACCESS_TOKEN_FAILED', result.errmsg || '获取微信 access_token 失败', result)
  }
  if (!result.access_token) {
    throw createHttpError(502, 'WECHAT_ACCESS_TOKEN_BAD_RESPONSE', '微信 access_token 返回为空', result)
  }

  cachedAccessToken = {
    value: result.access_token,
    expiresAt: Date.now() + Number(result.expires_in || 7200) * 1000
  }

  return cachedAccessToken.value
}

async function getPhoneNumber(code) {
  const accessToken = await getAccessToken()
  const query = new URLSearchParams({ access_token: accessToken })
  const result = await httpsJson(
    'POST',
    `https://api.weixin.qq.com/wxa/business/getuserphonenumber?${query.toString()}`,
    { code }
  )

  if (result.errcode) {
    throw createHttpError(400, 'WECHAT_PHONE_FAILED', result.errmsg || '获取微信手机号失败', result)
  }
  if (!result.phone_info || !result.phone_info.phoneNumber) {
    throw createHttpError(502, 'WECHAT_PHONE_BAD_RESPONSE', '微信手机号返回为空', result)
  }

  return result.phone_info
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let raw = ''
    request.setEncoding('utf8')
    request.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 1024 * 1024) {
        reject(createHttpError(413, 'BODY_TOO_LARGE', '请求体过大'))
        request.destroy()
      }
    })
    request.on('end', () => {
      if (!raw) {
        resolve({})
        return
      }

      try {
        resolve(JSON.parse(raw))
      } catch (error) {
        reject(createHttpError(400, 'INVALID_JSON', '请求体不是合法 JSON'))
      }
    })
    request.on('error', reject)
  })
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': config.allowedOrigin,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
  })
  response.end(JSON.stringify(payload))
}

function getBearerToken(request) {
  const value = request.headers.authorization || ''
  if (!value.startsWith('Bearer ')) return ''
  return value.slice('Bearer '.length).trim()
}

function findAuthedUser(request) {
  const payload = verifySessionToken(getBearerToken(request))
  const users = readUsers()
  const user = users.find((item) => item.id === payload.sub)

  if (!user) {
    throw createHttpError(401, 'USER_NOT_FOUND', '登录用户不存在')
  }

  return { users, user }
}

async function handleWechatLogin(request) {
  const body = await readBody(request)
  const code = String(body.code || '').trim()

  if (!code) {
    throw createHttpError(400, 'CODE_REQUIRED', '缺少 wx.login 返回的 code')
  }

  const session = await code2Session(code)
  const users = readUsers()
  const id = userIdFromOpenId(session.openid)
  const now = nowIso()
  let user = users.find((item) => item.id === id)

  if (!user) {
    user = {
      id,
      openid: session.openid,
      unionid: session.unionid || '',
      profile: null,
      phone: null,
      createdAt: now
    }
    users.unshift(user)
  }

  user.openid = session.openid
  user.unionid = session.unionid || user.unionid || ''
  user.sessionKey = session.session_key
  user.lastLoginAt = now
  user.lastScene = body.scene || ''
  user.lastLaunchOptions = body.launchOptions || null
  writeUsers(users)

  return {
    token: createSessionToken(user.id),
    tokenType: 'Bearer',
    expiresIn: TOKEN_TTL_SECONDS,
    user: publicUser(user)
  }
}

async function handleProfileUpdate(request) {
  const body = await readBody(request)
  const { users, user } = findAuthedUser(request)
  const profile = sanitizeProfile(body.userInfo || body.profile)

  if (!profile.nickName && !profile.avatarUrl) {
    throw createHttpError(400, 'PROFILE_REQUIRED', '缺少微信用户资料')
  }

  if (body.rawData && body.signature && user.sessionKey) {
    const expected = crypto.createHash('sha1').update(`${body.rawData}${user.sessionKey}`).digest('hex')
    if (expected !== body.signature) {
      throw createHttpError(400, 'PROFILE_SIGNATURE_INVALID', '微信用户资料签名校验失败')
    }
  }

  user.profile = profile
  user.profileUpdatedAt = nowIso()
  writeUsers(users)

  return { user: publicUser(user) }
}

async function handlePhoneUpdate(request) {
  const body = await readBody(request)
  const code = String(body.code || '').trim()

  if (!code) {
    throw createHttpError(400, 'PHONE_CODE_REQUIRED', '缺少 getPhoneNumber 返回的 code')
  }

  const { users, user } = findAuthedUser(request)
  const phoneInfo = await getPhoneNumber(code)

  user.phone = {
    phoneNumber: phoneInfo.phoneNumber,
    purePhoneNumber: phoneInfo.purePhoneNumber || phoneInfo.phoneNumber,
    countryCode: phoneInfo.countryCode || '',
    watermark: phoneInfo.watermark || null,
    updatedAt: nowIso()
  }
  writeUsers(users)

  return {
    phone: Object.assign({}, user.phone, { phoneNumber: maskPhone(user.phone.phoneNumber) }),
    user: publicUser(user)
  }
}

async function route(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`)

  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {})
    return
  }

  if (request.method === 'GET' && url.pathname === '/api/health') {
    sendJson(response, 200, {
      ok: true,
      wechatConfigured: Boolean(config.appId && config.appSecret),
      appId: config.appId || null
    })
    return
  }

  if (request.method === 'POST' && url.pathname === '/api/wechat/login') {
    sendJson(response, 200, await handleWechatLogin(request))
    return
  }

  if (request.method === 'GET' && url.pathname === '/api/me') {
    const { user } = findAuthedUser(request)
    sendJson(response, 200, { user: publicUser(user) })
    return
  }

  if (request.method === 'POST' && url.pathname === '/api/wechat/profile') {
    sendJson(response, 200, await handleProfileUpdate(request))
    return
  }

  if (request.method === 'POST' && url.pathname === '/api/wechat/phone') {
    sendJson(response, 200, await handlePhoneUpdate(request))
    return
  }

  throw createHttpError(404, 'NOT_FOUND', '接口不存在')
}

const server = http.createServer(async (request, response) => {
  try {
    await route(request, response)
  } catch (error) {
    const status = error.status || 500
    sendJson(response, status, {
      error: {
        code: error.code || 'INTERNAL_ERROR',
        message: error.message || '服务端异常',
        details: error.details || undefined
      }
    })
  }
})

server.listen(config.port, () => {
  console.log(`[wechat-auth] BFF listening on http://127.0.0.1:${config.port}`)
  if (!config.appId || !config.appSecret) {
    console.warn('[wechat-auth] Set WECHAT_MINIAPP_APPID and WECHAT_MINIAPP_SECRET before real WeChat login.')
  }
})

// 登录验证：账号/密码来自服务器上 /home/zilye/pw/pwds.properties 的 loginname/loginpw。
// 本地开发环境没有该文件，不启用验证（authEnabled=false，所有请求放行）。
import { randomBytes } from 'node:crypto'
import { pwFile, readPwFile } from './pwfile.js'
import { logger } from './logger.js'

const pw = readPwFile()
const loginName = pw.loginname
const loginPw = pw.loginpw

// 文件存在但缺少 loginname/loginpw 时：为避免所有人被锁在门外，禁用验证并给出醒目告警
export const authEnabled = Boolean(loginName && loginPw)

if (authEnabled) {
  logger.info('登录验证已启用（账号来自密码文件 loginname/loginpw）')
} else {
  logger.warn(
    `登录验证未启用：密码文件 ${pwFile} 不存在或缺少 loginname/loginpw 键（本地开发环境属正常，服务器上请检查该文件）`,
  )
}

// 内存会话表：token -> { username, expiresAt }。进程重启后会话全部失效，需重新登录。
const SESSION_TTL_MS = 12 * 60 * 60 * 1000
const sessions = new Map()

export function verifyCredentials(username, password) {
  if (!authEnabled) {
    return true
  }
  return username === loginName && password === loginPw
}

export function createSession(username) {
  const token = randomBytes(32).toString('hex')
  sessions.set(token, { username, expiresAt: Date.now() + SESSION_TTL_MS })
  return token
}

export function destroySession(token) {
  sessions.delete(token)
}

// 校验请求携带的 Bearer token；验证未启用时直接放行。
// 返回 null 表示未通过。
export function checkSession(req) {
  if (!authEnabled) {
    return { username: 'local-dev' }
  }
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return null
  }
  const token = header.slice('Bearer '.length)
  const session = sessions.get(token)
  if (!session || session.expiresAt < Date.now()) {
    return null
  }
  return session
}

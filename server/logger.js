// 统一的运行日志模块：把运行日志和错误信息写入 runtime.log 文件，同时镜像输出到控制台。
//
// 日志文件优先级：
//   1. 环境变量 LOG_FILE
//   2. 服务器部署目录 /home/zilye/workspace/rr-library/logs/runtime.log
//   3. 本地开发环境无法创建上述目录时，回退到项目内 logs/runtime.log
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const DEFAULT_LOG_FILE = '/home/zilye/workspace/rr-library/logs/runtime.log'
// 日志文件超过该大小时轮转为 runtime.log.1，避免无限增长
const MAX_LOG_SIZE = 10 * 1024 * 1024

function resolveLogFile() {
  const candidates = [
    process.env.LOG_FILE,
    DEFAULT_LOG_FILE,
    path.join(projectRoot, 'logs', 'runtime.log'),
  ].filter(Boolean)
  for (const file of candidates) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.accessSync(path.dirname(file), fs.constants.W_OK)
      return file
    } catch {
      // 该候选路径不可用（如本地开发时没有 /home/zilye），尝试下一个
    }
  }
  return null
}

const logFile = resolveLogFile()

if (logFile) {
  try {
    const stat = fs.statSync(logFile)
    if (stat.size > MAX_LOG_SIZE) {
      fs.renameSync(logFile, `${logFile}.1`)
    }
  } catch {
    // 文件尚不存在时忽略
  }
}

const pad = (n, len = 2) => String(n).padStart(len, '0')

function timestamp(d = new Date()) {
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`
  )
}

function formatError(err) {
  if (err instanceof Error) {
    let text = err.stack || `${err.name}: ${err.message}`
    if (err.cause) {
      text += `\nCaused by: ${formatError(err.cause)}`
    }
    return text
  }
  return typeof err === 'string' ? err : JSON.stringify(err)
}

const consoleFn = { INFO: console.log, WARN: console.warn, ERROR: console.error }

// 使用同步追加写入：单行一次 write 调用，多个进程（vite + API server）同时写同一文件
// 也不会出现行内容交错；进程异常退出时日志不丢失。
function write(level, message, err) {
  const line =
    `[${timestamp()}] [${level}] ${message}` + (err !== undefined ? `\n${formatError(err)}` : '')
  if (logFile) {
    try {
      fs.appendFileSync(logFile, `${line}\n`, 'utf8')
    } catch {
      // 日志写入失败时不打断主流程
    }
  }
  const fn = consoleFn[level] || console.log
  fn(line)
}

export const logger = {
  info: (message) => write('INFO', message),
  warn: (message, err) => write('WARN', message, err),
  error: (message, err) => write('ERROR', message, err),
  /** 实际使用的日志文件路径；无法创建任何候选目录时为 null（仅输出控制台） */
  get file() {
    return logFile
  },
}

export { logFile }

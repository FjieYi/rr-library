// 同时启动 API 服务(3001) 与 vite 开发服务器(3000)，任一方退出时整体退出。
// 用法：yarn dev:all（等价于分别执行 yarn server 与 yarn dev）
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { logger } from './logger.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

logger.info(`[dev:all] 启动前后端服务，运行日志文件: ${logger.file ?? '（无，仅控制台输出）'}`)

const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
if (!existsSync(viteBin)) {
  logger.error('[dev:all] 未找到 vite，请先执行 yarn install')
  process.exit(1)
}

function run(name, args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit' })
  child.on('error', (err) => {
    logger.error(`[dev:all] 启动 ${name} 失败`, err)
    process.exit(1)
  })
  child.on('exit', (code, signal) => {
    logger.info(`[dev:all] ${name} 退出: code=${code} signal=${signal ?? '-'}`)
  })
  return child
}

const api = run('API server (3001)', [path.join(root, 'server', 'index.js')])
const web = run('vite (3000)', [viteBin])

// 任一子进程退出时结束另一个，避免残留孤儿进程
let shuttingDown = false
function shutdown(code) {
  if (shuttingDown) return
  shuttingDown = true
  logger.info(`[dev:all] 正在关闭所有子进程 (exit=${code})…`)
  api.kill()
  web.kill()
  setTimeout(() => process.exit(code), 3000).unref()
}
api.on('exit', (code) => shutdown(code ?? 1))
web.on('exit', (code) => shutdown(code ?? 1))
process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { logger } from './server/logger.js'

const API_TARGET = process.env.API_TARGET || 'http://localhost:3001'

// 启动信息与代理错误写入运行日志（与 API server 共用 server/logger.js）
const logPlugin = (): Plugin => ({
  name: 'rr-library-logger',
  configureServer(server) {
    server.httpServer?.once('listening', () => {
      logger.info(
        `[vite] 开发服务器已启动: http://localhost:${server.config.server.port}，代理 /api -> ${API_TARGET}`,
      )
    })
  },
})

export default defineConfig({
  plugins: [react(), logPlugin()],
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/api': {
        target: API_TARGET,
        configure: (proxy: any) => {
          // 后端 API 未启动或不可达（如启动时数据库连接失败）时：
          // 1) 把详细错误写入运行日志；2) 给前端返回明确的 502 JSON，而不是裸的 ECONNREFUSED
          proxy.on('error', (err: any, req: any, res: any) => {
            logger.error(
              `[vite] 代理请求失败: ${req?.method ?? '?'} ${req?.url ?? ''}（后端 ${API_TARGET} 未启动或不可达）`,
              err,
            )
            if (!res || res.headersSent || res.writableEnded) return
            res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' })
            res.end(
              JSON.stringify({
                message: `后端 API 服务未启动或不可达（${API_TARGET}）。请先启动 API 服务：yarn server，或使用 yarn dev:all 同时启动前后端`,
              }),
            )
          })
        },
      },
    },
  },
})

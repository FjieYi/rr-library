import express from 'express'
import { pool, READ_HISTORY, ensureTable } from './db.js'
import { logger } from './logger.js'
import { authEnabled, verifyCredentials, createSession, destroySession, checkSession } from './auth.js'

const app = express()
app.use(express.json())

// 请求日志：方法、路径、状态码、耗时
app.use((req, res, next) => {
  const start = Date.now()
  res.on('finish', () => {
    logger.info(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`)
  })
  next()
})

// async 路由包装，兼容 express 4/5 的错误转发
const ah = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

const toDto = (row) => ({
  id: row.id,
  bookName: row.book_name,
  author: row.author,
  borrowTime: row.borrow_time,
  createTime: row.create_time,
  bookComment: row.book_comment,
  note: row.note,
  isBorrow: row.is_borrow,
})

// 非空字符串截断后返回，否则返回 null
const strOrNull = (value, max) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null

// 健康检查：验证 API 服务与数据库连通性
app.get('/api/health', ah(async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ status: 'ok', db: 'up' })
  } catch (err) {
    logger.error('健康检查失败：数据库不可达', err)
    res.status(503).json({ status: 'error', db: 'down' })
  }
}))

// 登录：账号/密码来自 /home/zilye/pw/pwds.properties 的 loginname/loginpw（见 server/auth.js）。
// 本地开发没有该文件时不验证，直接放行。
app.post('/api/login', (req, res) => {
  const { username, password } = req.body ?? {}
  const name = typeof username === 'string' ? username.trim() : ''
  const pass = typeof password === 'string' ? password : ''
  if (!authEnabled) {
    logger.info(`[login] 登录验证未启用（本地开发），用户「${name || '(空)'}」直接放行`)
    res.json({ token: createSession(name || 'local-dev'), username: name || 'local-dev' })
    return
  }
  if (!name || !pass || !verifyCredentials(name, pass)) {
    logger.warn(`[login] 登录失败: username=「${name}」 IP=${req.ip}`)
    res.status(401).json({ message: '账号或密码错误' })
    return
  }
  logger.info(`[login] 用户「${name}」登录成功 IP=${req.ip}`)
  res.json({ token: createSession(name), username: name })
})

// 登出：销毁当前会话
app.post('/api/logout', (req, res) => {
  const header = req.headers.authorization
  if (header && header.startsWith('Bearer ')) {
    destroySession(header.slice('Bearer '.length))
  }
  res.status(204).end()
})

// 登录校验中间件：/api/login、/api/logout、/api/health 之后注册，保护其余所有 /api 路由
app.use('/api', (req, res, next) => {
  const session = checkSession(req)
  if (!session) {
    logger.warn(`[auth] 未登录或会话已过期的请求被拒绝: ${req.method} ${req.originalUrl} IP=${req.ip}`)
    res.status(401).json({ message: '未登录或会话已过期，请重新登录' })
    return
  }
  req.session = session
  next()
})

// 列表：isBorrow=true 阅读历史，false 意愿清单
app.get('/api/read-history', ah(async (req, res) => {
  const isBorrow = req.query.isBorrow !== 'false'
  const { rows } = await pool.query(
    `SELECT * FROM ${READ_HISTORY} WHERE is_borrow = $1 ORDER BY id`,
    [isBorrow],
  )
  res.json(rows.map(toDto))
}))

// 新增
app.post('/api/read-history', ah(async (req, res) => {
  const { bookName, author, isBorrow = true, borrowTime, bookComment, note } = req.body ?? {}
  const name = strOrNull(bookName, 50)
  if (!name) {
    res.status(400).json({ message: '书名不能为空' })
    return
  }
  const isB = Boolean(isBorrow)
  // borrow_time 在表定义中为 NOT NULL：阅读历史取表单值，意愿清单由服务端补当前时间
  const time = isB ? borrowTime : borrowTime || new Date().toISOString()
  if (!time) {
    res.status(400).json({ message: '借阅时间不能为空' })
    return
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO ${READ_HISTORY} (book_name, author, borrow_time, create_time, book_comment, note, is_borrow)
       VALUES ($1, $2, $3, now(), $4, $5, $6)
       RETURNING *`,
      [name, strOrNull(author, 100), time, strOrNull(bookComment, 1000), strOrNull(note, 200), isB],
    )
    res.status(201).json(toDto(rows[0]))
  } catch (err) {
    if (err.code === '23505') {
      res.status(409).json({ message: `书名「${name}」已存在` })
      return
    }
    throw err
  }
}))

// 更新
app.put('/api/read-history/:id', ah(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: '非法的 id' })
    return
  }
  const { bookName, author, borrowTime, bookComment, note } = req.body ?? {}
  const name = strOrNull(bookName, 50)
  if (!name) {
    res.status(400).json({ message: '书名不能为空' })
    return
  }
  try {
    // 未传借阅时间（意愿清单）时保留原值，不破坏 NOT NULL 约束
    const { rows } = await pool.query(
      `UPDATE ${READ_HISTORY}
       SET book_name = $2,
           author = $3,
           borrow_time = COALESCE($4, borrow_time),
           book_comment = $5,
           note = $6
       WHERE id = $1
       RETURNING *`,
      [id, name, strOrNull(author, 100), borrowTime || null, strOrNull(bookComment, 1000), strOrNull(note, 200)],
    )
    if (rows.length === 0) {
      res.status(404).json({ message: '记录不存在' })
      return
    }
    res.json(toDto(rows[0]))
  } catch (err) {
    if (err.code === '23505') {
      res.status(409).json({ message: `书名「${name}」已存在` })
      return
    }
    throw err
  }
}))

// 删除
app.delete('/api/read-history/:id', ah(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: '非法的 id' })
    return
  }
  const { rowCount } = await pool.query(`DELETE FROM ${READ_HISTORY} WHERE id = $1`, [id])
  if (rowCount === 0) {
    res.status(404).json({ message: '记录不存在' })
    return
  }
  res.status(204).end()
}))

// 统一错误处理：把完整错误信息（含堆栈）写入运行日志
app.use((err, req, res, next) => {
  logger.error(`请求处理失败: ${req.method} ${req.originalUrl}`, err)
  if (res.headersSent) {
    next(err)
    return
  }
  res.status(500).json({ message: '服务器内部错误' })
})

const PORT = Number(process.env.PORT || 3001)

// 启动时可能数据库尚未就绪，带重试地初始化
const DB_INIT_RETRIES = Number(process.env.DB_INIT_RETRIES || 5)
const DB_INIT_DELAY_MS = Number(process.env.DB_INIT_DELAY_MS || 3000)

async function initDatabase() {
  let lastErr
  for (let attempt = 1; attempt <= DB_INIT_RETRIES; attempt++) {
    try {
      await ensureTable()
      return
    } catch (err) {
      lastErr = err
      logger.error(
        `数据库初始化失败（第 ${attempt}/${DB_INIT_RETRIES} 次）` +
          (attempt < DB_INIT_RETRIES ? `，${DB_INIT_DELAY_MS}ms 后重试` : ''),
        err,
      )
      if (attempt < DB_INIT_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, DB_INIT_DELAY_MS))
      }
    }
  }
  throw lastErr
}

async function start() {
  // 先监听端口，再初始化数据库：即使数据库暂时不可用，登录/健康检查等接口也能响应，
  // 避免“后端整个不可达”导致前端代理 ECONNREFUSED
  const server = app.listen(PORT, () => {
    logger.info(`API server 已启动: http://localhost:${PORT}`)
    logger.info(`运行日志文件: ${logger.file ?? '（无，仅控制台输出）'}`)
  })
  server.on('error', (err) => {
    // 端口被占用等监听失败的情况
    logger.error(`API server 监听端口 ${PORT} 失败`, err)
    process.exit(1)
  })

  initDatabase().catch((err) => {
    logger.error(
      `数据库初始化失败（已重试 ${DB_INIT_RETRIES} 次仍不可用），数据接口将返回 500。请检查数据库地址/密码配置，修复后重启 API server`,
      err,
    )
  })

  // 优雅关闭：记录日志并释放数据库连接池
  const shutdown = (signal) => {
    logger.info(`收到 ${signal}，正在关闭 API server…`)
    server.close(async () => {
      try {
        await pool.end()
        logger.info('API server 已关闭，数据库连接池已释放')
      } catch (err) {
        logger.error('关闭数据库连接池失败', err)
      } finally {
        process.exit(0)
      }
    })
    // 兜底：10 秒内未能正常关闭则强制退出
    setTimeout(() => process.exit(1), 10_000).unref()
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

process.on('unhandledRejection', (reason) => {
  logger.error('未处理的 Promise 拒绝 (unhandledRejection)', reason)
  process.exit(1)
})
process.on('uncaughtException', (err) => {
  logger.error('未捕获的异常 (uncaughtException)，进程即将退出', err)
  process.exit(1)
})

start().catch((err) => {
  logger.error('API server 启动失败（数据库不可用？请检查日志中的数据库错误）', err)
  process.exit(1)
})

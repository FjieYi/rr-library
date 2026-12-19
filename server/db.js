import { existsSync, readFileSync } from 'node:fs'
import { Pool } from 'pg'
import { logger } from './logger.js'

// 连接信息见 features/db-connection-info.sql：
//   host localhost:5432, db zxdb, user zxuser
// 密码优先级：环境变量 PGPASSWORD > 服务器上 /home/zilye/pw/pwds.properties 的 dbpw 键 > 开发默认值 zxuser
function readDbPassword() {
  const file = process.env.PW_FILE || '/home/zilye/pw/pwds.properties'
  if (!existsSync(file)) {
    return null
  }
  try {
    const text = readFileSync(file, 'utf8')
    for (const rawLine of text.split(/\r?\n/)) {
      const match = rawLine.match(/^\s*dbpw\s*=\s*(.+?)\s*$/)
      if (match) {
        return match[1]
      }
    }
    logger.warn(`密码文件 ${file} 中未找到 dbpw 键`)
  } catch (err) {
    logger.warn(`读取密码文件失败: ${file}`, err)
  }
  return null
}

const fromEnv = process.env.PGPASSWORD
const fromFile = fromEnv ? null : readDbPassword()

export const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE || 'zxdb',
  user: process.env.PGUSER || 'zxuser',
  password: fromEnv || fromFile || 'zxuser',
})

logger.info(
  `数据库配置: ${pool.options.host}:${pool.options.port}/${pool.options.database} ` +
    `(user=${pool.options.user}, 密码来源: ${fromEnv ? '环境变量 PGPASSWORD' : fromFile ? '密码文件 dbpw' : '开发默认值'})`,
)

// 连接池在空闲连接出错时发出 error 事件，必须监听，否则进程会崩溃
pool.on('error', (err) => {
  logger.error('PostgreSQL 连接池错误', err)
})

export const READ_HISTORY = '"RR_LIBRARY"."READ_HISTORY"'

// 表不存在时按 features/table-READ_HISTORY-definition.sql 自动创建
export async function ensureTable() {
  logger.info('检查数据库连接并确保数据表存在…')
  await pool.query('SELECT 1')
  await pool.query('CREATE SCHEMA IF NOT EXISTS "RR_LIBRARY"')
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "RR_LIBRARY"."READ_HISTORY"
    (
        id serial NOT NULL,
        book_name character varying(50) COLLATE pg_catalog."default" NOT NULL,
        author character varying(100) COLLATE pg_catalog."default",
        borrow_time timestamp with time zone NOT NULL,
        create_time timestamp with time zone NOT NULL,
        book_comment character varying(1000) COLLATE pg_catalog."default",
        note character varying(200) COLLATE pg_catalog."default",
        is_borrow boolean,
        CONSTRAINT "READ_HISTORY_pkey" PRIMARY KEY (id),
        CONSTRAINT uni_name UNIQUE (book_name)
    )
    TABLESPACE pg_default
  `)
  // 老库已存在表时补齐后加的 author 列
  await pool.query(
    `ALTER TABLE "RR_LIBRARY"."READ_HISTORY" ADD COLUMN IF NOT EXISTS author character varying(100)`,
  )
  logger.info(`数据表 ${READ_HISTORY} 就绪`)
}

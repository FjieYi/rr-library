import { Pool } from 'pg'

// 连接信息见 features/db-connection-info.sql：
//   host localhost:5432, db zxdb, user zxuser
// 密码在服务器上从 /home/zilye/pw/pwds.properties 的 dbpw 键读取，
// 开发环境可用环境变量 PGPASSWORD 覆盖，默认 zxuser
export const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE || 'zxdb',
  user: process.env.PGUSER || 'zxuser',
  password: process.env.PGPASSWORD || 'zxuser',
})

export const READ_HISTORY = '"RR_LIBRARY"."READ_HISTORY"'

// 表不存在时按 features/table-READ_HISTORY-definition.sql 自动创建
export async function ensureTable() {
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
}

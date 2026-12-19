// server/logger.js 的类型声明（供 vite.config.ts 等 TS 文件引用）
export interface Logger {
  info(message: string): void
  warn(message: string, err?: unknown): void
  error(message: string, err?: unknown): void
  /** 实际使用的日志文件路径；无法创建任何候选目录时为 null（仅输出控制台） */
  readonly file: string | null
}

export declare const logger: Logger
export declare const logFile: string | null
